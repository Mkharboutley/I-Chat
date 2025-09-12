from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import hashlib
import jwt
from passlib.context import CryptContext
import base64
from agora_token_builder import RtcTokenBuilder
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="Communication App API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-here')
ALGORITHM = "HS256"

# Agora configuration
AGORA_APP_ID = os.environ.get('AGORA_APP_ID')
AGORA_APP_CERTIFICATE = os.environ.get('AGORA_APP_CERTIFICATE')

if not all([AGORA_APP_ID, AGORA_APP_CERTIFICATE]):
    raise ValueError("Missing required Agora credentials")

print(f"✅ Agora configured with App ID: {AGORA_APP_ID[:8]}...")

# Models
class UserRegistration(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    avatar: Optional[str] = None
    bio: Optional[str] = None
    is_online: bool = True
    last_seen: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_verified: bool = False

class UserProfile(BaseModel):
    id: str
    name: str
    email: str
    avatar: Optional[str] = None
    bio: Optional[str] = None
    is_online: bool
    last_seen: datetime

class ChatPreview(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    participants: List[str]
    last_message: Optional[str] = None
    last_message_time: Optional[datetime] = None
    unread_count: int = 0
    is_muted: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chat_id: str
    sender_id: str
    content: str
    message_type: str = "text"  # text, image, video, audio, file
    reply_to: Optional[str] = None
    reactions: Dict[str, List[str]] = Field(default_factory=dict)  # emoji -> [user_ids]
    is_pinned: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    edited_at: Optional[datetime] = None

class MessageCreate(BaseModel):
    chat_id: str
    content: str
    message_type: str = "text"
    reply_to: Optional[str] = None

class Story(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    content: str
    media_url: Optional[str] = None
    media_type: str = "text"  # text, image, video
    viewers: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime = Field(default_factory=lambda: datetime.utcnow() + timedelta(hours=24))

class StoryCreate(BaseModel):
    content: str
    media_type: str = "text"

class Contact(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    contact_id: str
    is_blocked: bool = False
    added_at: datetime = Field(default_factory=datetime.utcnow)

# Video Calling Models
class TokenRequest(BaseModel):
    channelName: str
    uid: str
    role: int = 1  # 1 for host, 2 for audience
    expireTime: int = 3600

class CallInvitation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    from_user_id: str
    to_user_id: str
    channel_name: str
    call_type: str = "video"  # video, audio
    status: str = "pending"  # pending, accepted, declined, cancelled, timeout
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime = Field(default_factory=lambda: datetime.utcnow() + timedelta(seconds=30))

class CallSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    channel_name: str
    participants: List[str] = Field(default_factory=list)
    max_participants: int = 4
    call_type: str = "video"
    features: List[str] = Field(default_factory=lambda: ["video", "audio", "screen_share", "translation"])
    is_recording: bool = False
    translation_enabled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    ended_at: Optional[datetime] = None

class InviteToCallRequest(BaseModel):
    to_user_id: str
    call_type: str = "video"

class JoinCallRequest(BaseModel):
    channel_name: str

class TranslationRequest(BaseModel):
    channel_name: str
    source_language: str = "en"
    target_languages: List[str] = Field(default_factory=lambda: ["es", "fr", "de"])
    enable_transcription: bool = True

# Utility functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(security)):
    try:
        payload = jwt.decode(token.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegistration):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_password = hash_password(user_data.password)
    user = User(
        name=user_data.name,
        email=user_data.email,
    )
    
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserProfile(**user.dict())
    }

@api_router.post("/auth/login")
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user or not verify_password(user_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Update online status
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"is_online": True, "last_seen": datetime.utcnow()}}
    )
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserProfile(**user)
    }

# User Routes
@api_router.get("/users/me", response_model=UserProfile)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return UserProfile(**current_user.dict())

@api_router.put("/users/me")
async def update_profile(
    name: Optional[str] = None,
    bio: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    update_data = {}
    if name:
        update_data["name"] = name
    if bio:
        update_data["bio"] = bio
    
    if update_data:
        await db.users.update_one({"id": current_user.id}, {"$set": update_data})
    
    return {"message": "Profile updated successfully"}

@api_router.get("/users/search")
async def search_users(
    query: str,
    current_user: User = Depends(get_current_user)
):
    users = await db.users.find({
        "$and": [
            {"id": {"$ne": current_user.id}},
            {"$or": [
                {"name": {"$regex": query, "$options": "i"}},
                {"email": {"$regex": query, "$options": "i"}}
            ]}
        ]
    }).to_list(10)
    
    return [UserProfile(**user) for user in users]

# Chat Routes
@api_router.get("/chats")
async def get_chats(current_user: User = Depends(get_current_user)):
    chats = await db.chats.find({
        "participants": current_user.id
    }).sort("last_message_time", -1).to_list(100)
    
    # Get participant details for each chat
    chat_list = []
    for chat in chats:
        # Remove MongoDB ObjectId
        if "_id" in chat:
            del chat["_id"]
            
        other_participant_id = next((p for p in chat["participants"] if p != current_user.id), None)
        if not other_participant_id:
            continue
            
        other_user = await db.users.find_one({"id": other_participant_id})
        if other_user:
            # Remove MongoDB ObjectId from user data
            if "_id" in other_user:
                del other_user["_id"]
            
        chat_preview = {
            **chat,
            "other_user": UserProfile(**other_user) if other_user else None
        }
        chat_list.append(chat_preview)
    
    return chat_list

@api_router.post("/chats")
async def create_chat(
    contact_id: str,
    current_user: User = Depends(get_current_user)
):
    # Check if chat already exists
    existing_chat = await db.chats.find_one({
        "participants": {"$all": [current_user.id, contact_id]}
    })
    
    if existing_chat:
        return {"chat_id": existing_chat["id"]}
    
    # Create new chat
    chat = ChatPreview(participants=[current_user.id, contact_id])
    await db.chats.insert_one(chat.dict())
    
    return {"chat_id": chat.id}

@api_router.delete("/chats/{chat_id}")
async def delete_chat(
    chat_id: str,
    current_user: User = Depends(get_current_user)
):
    # Delete chat and all messages
    await db.chats.delete_one({"id": chat_id, "participants": current_user.id})
    await db.messages.delete_many({"chat_id": chat_id})
    
    return {"message": "Chat deleted successfully"}

# Message Routes
@api_router.get("/chats/{chat_id}/messages")
async def get_messages(
    chat_id: str,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user)
):
    # Verify user is participant in chat
    chat = await db.chats.find_one({"id": chat_id, "participants": current_user.id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    messages = await db.messages.find({
        "chat_id": chat_id
    }).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    # Remove MongoDB ObjectIds from messages
    cleaned_messages = []
    for msg in messages:
        if "_id" in msg:
            del msg["_id"]
        cleaned_messages.append(Message(**msg))
    
    return list(reversed(cleaned_messages))

@api_router.post("/messages")
async def send_message(
    message_data: MessageCreate,
    current_user: User = Depends(get_current_user)
):
    # Verify user is participant in chat
    chat = await db.chats.find_one({"id": message_data.chat_id, "participants": current_user.id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    
    # Create message
    message = Message(
        chat_id=message_data.chat_id,
        sender_id=current_user.id,
        content=message_data.content,
        message_type=message_data.message_type,
        reply_to=message_data.reply_to
    )
    
    await db.messages.insert_one(message.dict())
    
    # Update chat last message
    await db.chats.update_one(
        {"id": message_data.chat_id},
        {
            "$set": {
                "last_message": message_data.content,
                "last_message_time": message.created_at
            }
        }
    )
    
    return message

@api_router.post("/messages/{message_id}/react")
async def react_to_message(
    message_id: str,
    emoji: str,
    current_user: User = Depends(get_current_user)
):
    message = await db.messages.find_one({"id": message_id})
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    reactions = message.get("reactions", {})
    
    # Toggle reaction
    if emoji in reactions:
        if current_user.id in reactions[emoji]:
            reactions[emoji].remove(current_user.id)
            if not reactions[emoji]:
                del reactions[emoji]
        else:
            reactions[emoji].append(current_user.id)
    else:
        reactions[emoji] = [current_user.id]
    
    await db.messages.update_one(
        {"id": message_id},
        {"$set": {"reactions": reactions}}
    )
    
    return {"message": "Reaction updated"}

# Story Routes
@api_router.get("/stories")
async def get_stories(current_user: User = Depends(get_current_user)):
    # Get stories from contacts and current user
    contacts = await db.contacts.find({"user_id": current_user.id}).to_list(100)
    contact_ids = [c["contact_id"] for c in contacts] + [current_user.id]
    
    stories = await db.stories.find({
        "user_id": {"$in": contact_ids},
        "expires_at": {"$gt": datetime.utcnow()}
    }).sort("created_at", -1).to_list(100)
    
    # Remove MongoDB ObjectIds from stories
    cleaned_stories = []
    for story in stories:
        if "_id" in story:
            del story["_id"]
        cleaned_stories.append(Story(**story))
    
    return cleaned_stories

@api_router.post("/stories")
async def create_story(
    story_data: StoryCreate,
    current_user: User = Depends(get_current_user)
):
    story = Story(
        user_id=current_user.id,
        content=story_data.content,
        media_type=story_data.media_type
    )
    
    await db.stories.insert_one(story.dict())
    return story

@api_router.post("/stories/{story_id}/view")
async def view_story(
    story_id: str,
    current_user: User = Depends(get_current_user)
):
    await db.stories.update_one(
        {"id": story_id},
        {"$addToSet": {"viewers": current_user.id}}
    )
    
    return {"message": "Story viewed"}

# Contact Routes
@api_router.post("/contacts")
async def add_contact(
    contact_id: str,
    current_user: User = Depends(get_current_user)
):
    # Check if contact exists
    contact_user = await db.users.find_one({"id": contact_id})
    if not contact_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if already in contacts
    existing_contact = await db.contacts.find_one({
        "user_id": current_user.id,
        "contact_id": contact_id
    })
    
    if existing_contact:
        return {"message": "Already in contacts"}
    
    contact = Contact(user_id=current_user.id, contact_id=contact_id)
    await db.contacts.insert_one(contact.dict())
    
    return {"message": "Contact added successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()