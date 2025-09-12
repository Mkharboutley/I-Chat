import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  ArrowLeft, 
  Phone, 
  Video, 
  MoreVertical, 
  Send, 
  Plus, 
  Smile, 
  Mic, 
  Camera,
  Paperclip,
  Reply,
  Heart,
  ThumbsUp,
  Laugh,
  MessageCircle,
  PhoneCall,
  VideoIcon
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatScreen = () => {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { chats, messages, fetchMessages, sendMessage, reactToMessage } = useChat();
  const { isDark } = useTheme();
  
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callLoading, setCallLoading] = useState(false);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const callPollInterval = useRef(null);

  const currentChat = chats.find(chat => chat.id === chatId);
  const chatMessages = messages[chatId] || [];

  useEffect(() => {
    if (chatId) {
      fetchMessages(chatId);
      
      // Start polling for call invitations
      startCallPolling();
    }
    
    return () => {
      if (callPollInterval.current) {
        clearInterval(callPollInterval.current);
      }
    };
  }, [chatId, fetchMessages]);

  // Poll for incoming call invitations
  const startCallPolling = () => {
    const pollForCalls = async () => {
      try {
        const response = await axios.get(`${API}/call-invitations`);
        const invitations = response.data;
        
        // Find pending invitations
        const pendingInvitation = invitations.find(inv => inv.status === 'pending');
        if (pendingInvitation && !incomingCall) {
          setIncomingCall(pendingInvitation);
        }
      } catch (error) {
        console.error('Error polling for calls:', error);
      }
    };
    
    pollForCalls(); // Initial check
    callPollInterval.current = setInterval(pollForCalls, 2000); // Poll every 2 seconds
  };

  // Start video call
  const startVideoCall = async () => {
    if (!currentChat?.other_user) {
      toast.error('Cannot start call');
      return;
    }
    
    setCallLoading(true);
    
    try {
      const response = await axios.post(`${API}/invite-to-call`, {
        to_user_id: currentChat.other_user.id,
        call_type: 'video'
      });
      
      toast.success('Video call invitation sent');
      
      // Navigate to video call screen
      navigate(`/video-call/${response.data.channel_name}`);
      
    } catch (error) {
      console.error('Failed to start video call:', error);
      toast.error('Failed to start video call');
    } finally {
      setCallLoading(false);
    }
  };

  // Start audio call
  const startAudioCall = async () => {
    if (!currentChat?.other_user) {
      toast.error('Cannot start call');
      return;
    }
    
    setCallLoading(true);
    
    try {
      const response = await axios.post(`${API}/invite-to-call`, {
        to_user_id: currentChat.other_user.id,
        call_type: 'audio'
      });
      
      toast.success('Audio call invitation sent');
      
      // Navigate to video call screen (works for audio too)
      navigate(`/video-call/${response.data.channel_name}`);
      
    } catch (error) {
      console.error('Failed to start audio call:', error);
      toast.error('Failed to start audio call');
    } finally {
      setCallLoading(false);
    }
  };

  // Handle incoming call invitation
  const handleCallInvitation = async (accept) => {
    if (!incomingCall) return;
    
    try {
      const response = await axios.post(`${API}/respond-to-call/${incomingCall.id}`, null, {
        params: { response: accept ? 'accept' : 'decline' }
      });
      
      if (accept && response.data.status === 'accepted') {
        toast.success('Call accepted');
        navigate(`/video-call/${response.data.channel_name}`);
      } else {
        toast.success('Call declined');
      }
      
      setIncomingCall(null);
      
    } catch (error) {
      console.error('Failed to respond to call:', error);
      toast.error('Failed to respond to call');
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!message.trim() || loading) return;

    const messageContent = message.trim();
    setMessage('');
    setLoading(true);

    try {
      await sendMessage(chatId, messageContent, 'text', replyTo?.id);
      setReplyTo(null);
      inputRef.current?.focus();
    } catch (error) {
      toast.error('Failed to send message');
      setMessage(messageContent);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleLongPress = (messageItem) => {
    setSelectedMessage(messageItem);
  };

  const handleReact = async (messageId, emoji) => {
    try {
      await reactToMessage(messageId, emoji);
      setSelectedMessage(null);
    } catch (error) {
      toast.error('Failed to react to message');
    }
  };

  const handleReply = (messageItem) => {
    setReplyTo(messageItem);
    setSelectedMessage(null);
    inputRef.current?.focus();
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getInitials = (name) => {
    return name ? name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2) : '';
  };

  const emojis = ['❤️', '👍', '😂', '😮', '😢', '😡'];

  if (!currentChat) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Chat not found</p>
          <button
            onClick={() => navigate('/home')}
            className="mt-4 text-emerald-600 hover:text-emerald-700"
          >
            Go back to chats
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="bg-emerald-600 text-white safe-area-top">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/home')}
              className="p-1 rounded-full hover:bg-emerald-700 transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 bg-emerald-700 rounded-full flex items-center justify-center">
                  {currentChat.other_user?.avatar ? (
                    <img 
                      src={currentChat.other_user.avatar} 
                      alt={currentChat.other_user.name} 
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-emerald-100 font-medium text-sm">
                      {getInitials(currentChat.other_user?.name || '')}
                    </span>
                  )}
                </div>
                {currentChat.other_user?.is_online && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border border-emerald-600"></div>
                )}
              </div>
              
              <div>
                <h2 className="font-semibold text-sm">
                  {currentChat.other_user?.name || 'Unknown User'}
                </h2>
                <p className="text-xs text-emerald-100">
                  {currentChat.other_user?.is_online ? 'Online' : 'Last seen recently'}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={startAudioCall}
              disabled={callLoading}
              className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors disabled:opacity-50"
            >
              <Phone className="w-5 h-5 text-white" />
            </button>
            <button 
              onClick={startVideoCall}
              disabled={callLoading}
              className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors disabled:opacity-50"
            >
              <Video className="w-5 h-5 text-white" />
            </button>
            <button className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors">
              <MoreVertical className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-gray-50 px-4 py-4">
        {chatMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
            <p className="text-center">No messages yet</p>
            <p className="text-sm text-center mt-1">Start the conversation!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.map((msg, index) => {
              const isOwn = msg.sender_id === user.id;
              const showTime = index === 0 || 
                (new Date(msg.created_at).getTime() - new Date(chatMessages[index - 1].created_at).getTime()) > 300000;

              return (
                <div key={msg.id}>
                  {showTime && (
                    <div className="text-center text-xs text-gray-500 my-4">
                      {formatTime(msg.created_at)}
                    </div>
                  )}
                  
                  <div
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    onTouchStart={() => setTimeout(() => handleLongPress(msg), 500)}
                    onMouseDown={() => setTimeout(() => handleLongPress(msg), 500)}
                  >
                    <div className={`max-w-xs lg:max-w-md ${isOwn ? 'message-sent' : 'message-received'}`}>
                      {/* Reply indicator */}
                      {msg.reply_to && (
                        <div className={`text-xs p-2 rounded-t-lg border-l-2 ${
                          isOwn 
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-700' 
                            : 'bg-gray-100 border-gray-300 text-gray-600'
                        }`}>
                          <Reply className="w-3 h-3 inline mr-1" />
                          Replying to message
                        </div>
                      )}
                      
                      {/* Message bubble */}
                      <div
                        className={`px-4 py-2 rounded-2xl ${
                          isOwn
                            ? 'chat-bubble-sent text-white'
                            : 'chat-bubble-received text-gray-900'
                        } ${msg.reply_to ? 'rounded-t-none' : ''}`}
                      >
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                        
                        {/* Message reactions */}
                        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {Object.entries(msg.reactions).map(([emoji, userIds]) => (
                              <span
                                key={emoji}
                                className="text-xs bg-white bg-opacity-20 rounded-full px-2 py-1 flex items-center space-x-1"
                              >
                                <span>{emoji}</span>
                                <span className="text-xs">{userIds.length}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      {/* Message time */}
                      <div className={`text-xs text-gray-500 mt-1 ${isOwn ? 'text-right' : 'text-left'}`}>
                        {formatTime(msg.created_at)}
                        {isOwn && (
                          <span className="ml-1">
                            ✓
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Reply Preview */}
      {replyTo && (
        <div className="px-4 py-2 bg-gray-100 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Reply className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-xs text-gray-600">Replying to</p>
                <p className="text-sm text-gray-900 truncate max-w-48">
                  {replyTo.content}
                </p>
              </div>
            </div>
            <button
              onClick={() => setReplyTo(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 safe-area-bottom">
        <div className="px-4 py-3">
          <div className="flex items-end space-x-2">
            <button className="p-2 text-gray-500 hover:text-gray-700 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
            
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
                className="w-full px-4 py-2 bg-gray-100 rounded-full resize-none max-h-20 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-colors"
                rows={1}
                style={{
                  minHeight: '40px',
                  height: Math.min(Math.max(40, message.split('\n').length * 20), 80) + 'px'
                }}
              />
              
              {!message.trim() && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                  <button className="text-gray-500 hover:text-gray-700 transition-colors">
                    <Camera className="w-5 h-5" />
                  </button>
                  <button className="text-gray-500 hover:text-gray-700 transition-colors">
                    <Paperclip className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
            
            {message.trim() ? (
              <button
                onClick={handleSendMessage}
                disabled={loading}
                className="p-2 bg-emerald-500 text-white rounded-full hover:bg-emerald-600 transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            ) : (
              <button className="p-2 text-gray-500 hover:text-gray-700 transition-colors">
                <Mic className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Message Options Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-4 m-4 max-w-sm w-full">
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">React to message:</p>
              <div className="flex justify-center space-x-3">
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleReact(selectedMessage.id, emoji)}
                    className="text-2xl hover:scale-110 transition-transform emoji-reaction"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="space-y-2">
              <button
                onClick={() => handleReply(selectedMessage)}
                className="w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-colors"
              >
                <Reply className="w-5 h-5 text-gray-500" />
                <span>Reply</span>
              </button>
              
              <button
                onClick={() => setSelectedMessage(null)}
                className="w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-colors"
              >
                <span>Translate</span>
              </button>
              
              <button
                onClick={() => setSelectedMessage(null)}
                className="w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 rounded-lg transition-colors"
              >
                <span>Pin</span>
              </button>
            </div>
            
            <button
              onClick={() => setSelectedMessage(null)}
              className="w-full mt-4 py-2 text-gray-500 hover:text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      
      {/* Incoming Call Modal */}
      {incomingCall && (
        <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="card-primary w-full max-w-sm m-4 text-center">
            <div className="p-6">
              {/* Caller info */}
              <div className="mb-6">
                <div 
                  className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{background: 'var(--color-surface)'}}
                >
                  {incomingCall.from_user?.avatar ? (
                    <img 
                      src={incomingCall.from_user.avatar} 
                      alt={incomingCall.from_user.name} 
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-semibold" style={{color: 'var(--color-accent)'}}>
                      {incomingCall.from_user?.name?.charAt(0)?.toUpperCase()}
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-bold mb-2" style={{color: 'var(--color-textPrimary)'}}>
                  {incomingCall.from_user?.name}
                </h3>
                <p className="flex items-center justify-center space-x-2" style={{color: 'var(--color-textSecondary)'}}>
                  {incomingCall.call_type === 'video' ? (
                    <>
                      <Video className="w-4 h-4" />
                      <span>Incoming video call</span>
                    </>
                  ) : (
                    <>
                      <Phone className="w-4 h-4" />
                      <span>Incoming audio call</span>
                    </>
                  )}
                </p>
              </div>
              
              {/* Call actions */}
              <div className="flex items-center justify-center space-x-6">
                <button
                  onClick={() => handleCallInvitation(false)}
                  className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-colors"
                >
                  <Phone className="w-6 h-6 text-white transform rotate-135" />
                </button>
                
                <button
                  onClick={() => handleCallInvitation(true)}
                  className="w-16 h-16 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center transition-colors"
                >
                  {incomingCall.call_type === 'video' ? (
                    <Video className="w-6 h-6 text-white" />
                  ) : (
                    <Phone className="w-6 h-6 text-white" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatScreen;