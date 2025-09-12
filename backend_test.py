import requests
import sys
import json
from datetime import datetime

class CommunicationAppTester:
    def __init__(self, base_url="https://readly.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token1 = None
        self.token2 = None
        self.user1_id = None
        self.user2_id = None
        self.chat_id = None
        self.message_id = None
        self.story_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.timestamp = datetime.now().strftime("%H%M%S")  # Store timestamp for consistent emails

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params or data)
            elif method == 'POST':
                if params:
                    response = requests.post(url, headers=headers, params=params, json=data)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"Response: {response.json()}")
                except:
                    print(f"Response text: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration for two users"""
        print("\n=== Testing User Registration ===")
        
        # Use timestamp to ensure unique emails
        timestamp = datetime.now().strftime("%H%M%S")
        
        # Register first user
        success1, response1 = self.run_test(
            "Register User 1",
            "POST",
            "auth/register",
            200,
            data={
                "name": "John Doe",
                "email": f"john{timestamp}@example.com",
                "password": "password123"
            }
        )
        
        if success1 and 'access_token' in response1:
            self.token1 = response1['access_token']
            self.user1_id = response1['user']['id']
            print(f"User 1 ID: {self.user1_id}")
        
        # Register second user
        success2, response2 = self.run_test(
            "Register User 2",
            "POST",
            "auth/register",
            200,
            data={
                "name": "Jane Smith",
                "email": f"jane{self.timestamp}@example.com",
                "password": "password123"
            }
        )
        
        if success2 and 'access_token' in response2:
            self.token2 = response2['access_token']
            self.user2_id = response2['user']['id']
            print(f"User 2 ID: {self.user2_id}")
        
        return success1 and success2

    def test_user_login(self):
        """Test user login"""
        print("\n=== Testing User Login ===")
        
        success, response = self.run_test(
            "Login User 1",
            "POST",
            "auth/login",
            200,
            data={
                "email": f"john{self.timestamp}@example.com",
                "password": "password123"
            }
        )
        
        # Update token1 with login token (in case registration token expired)
        if success and 'access_token' in response:
            self.token1 = response['access_token']
            print("Login successful, token updated")
        
        return success

    def test_user_profile(self):
        """Test user profile operations"""
        print("\n=== Testing User Profile ===")
        
        # Get current user profile
        success1, _ = self.run_test(
            "Get User Profile",
            "GET",
            "users/me",
            200,
            token=self.token1
        )
        
        # Update user profile
        success2, _ = self.run_test(
            "Update User Profile",
            "PUT",
            "users/me",
            200,
            data={
                "name": "John Updated",
                "bio": "Updated bio"
            },
            token=self.token1
        )
        
        return success1 and success2

    def test_user_search(self):
        """Test user search functionality"""
        print("\n=== Testing User Search ===")
        
        success, response = self.run_test(
            "Search Users",
            "GET",
            "users/search",
            200,
            data={"query": "jane"},
            token=self.token1
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            print(f"Found {len(response)} users")
        
        return success

    def test_chat_operations(self):
        """Test chat creation and management"""
        print("\n=== Testing Chat Operations ===")
        
        # Create chat between users
        success1, response1 = self.run_test(
            "Create Chat",
            "POST",
            "chats",
            200,
            params={"contact_id": self.user2_id},
            token=self.token1
        )
        
        if success1 and 'chat_id' in response1:
            self.chat_id = response1['chat_id']
            print(f"Chat ID: {self.chat_id}")
        
        # Get chats list
        success2, response2 = self.run_test(
            "Get Chats",
            "GET",
            "chats",
            200,
            token=self.token1
        )
        
        if success2 and isinstance(response2, list):
            print(f"Found {len(response2)} chats")
        
        return success1 and success2

    def test_messaging(self):
        """Test message operations"""
        print("\n=== Testing Messaging ===")
        
        if not self.chat_id:
            print("❌ No chat ID available for messaging tests")
            return False
        
        # Send message
        success1, response1 = self.run_test(
            "Send Message",
            "POST",
            "messages",
            200,
            data={
                "chat_id": self.chat_id,
                "content": "Hello from John!",
                "message_type": "text"
            },
            token=self.token1
        )
        
        if success1 and 'id' in response1:
            self.message_id = response1['id']
            print(f"Message ID: {self.message_id}")
        
        # Get messages
        success2, response2 = self.run_test(
            "Get Messages",
            "GET",
            f"chats/{self.chat_id}/messages",
            200,
            token=self.token1
        )
        
        if success2 and isinstance(response2, list):
            print(f"Found {len(response2)} messages")
        
        # React to message
        success3 = True
        if self.message_id:
            success3, _ = self.run_test(
                "React to Message",
                "POST",
                f"messages/{self.message_id}/react",
                200,
                params={"emoji": "👍"},
                token=self.token2
            )
        
        return success1 and success2 and success3

    def test_stories(self):
        """Test story operations"""
        print("\n=== Testing Stories ===")
        
        # Create story
        success1, response1 = self.run_test(
            "Create Story",
            "POST",
            "stories",
            200,
            data={
                "content": "My first story!",
                "media_type": "text"
            },
            token=self.token1
        )
        
        if success1 and 'id' in response1:
            self.story_id = response1['id']
            print(f"Story ID: {self.story_id}")
        
        # Get stories
        success2, response2 = self.run_test(
            "Get Stories",
            "GET",
            "stories",
            200,
            token=self.token1
        )
        
        if success2 and isinstance(response2, list):
            print(f"Found {len(response2)} stories")
        
        # View story
        success3 = True
        if self.story_id:
            success3, _ = self.run_test(
                "View Story",
                "POST",
                f"stories/{self.story_id}/view",
                200,
                token=self.token2
            )
        
        return success1 and success2 and success3

    def test_contacts(self):
        """Test contact operations"""
        print("\n=== Testing Contacts ===")
        
        success, _ = self.run_test(
            "Add Contact",
            "POST",
            "contacts",
            200,
            params={"contact_id": self.user2_id},
            token=self.token1
        )
        
        return success

    def test_chat_deletion(self):
        """Test chat deletion"""
        print("\n=== Testing Chat Deletion ===")
        
        if not self.chat_id:
            print("❌ No chat ID available for deletion test")
            return False
        
        success, _ = self.run_test(
            "Delete Chat",
            "DELETE",
            f"chats/{self.chat_id}",
            200,
            token=self.token1
        )
        
        return success

def main():
    print("🚀 Starting Communication App Backend Tests")
    print("=" * 50)
    
    tester = CommunicationAppTester()
    
    # Run all tests in sequence
    tests = [
        ("User Registration", tester.test_user_registration),
        ("User Login", tester.test_user_login),
        ("User Profile", tester.test_user_profile),
        ("User Search", tester.test_user_search),
        ("Chat Operations", tester.test_chat_operations),
        ("Messaging", tester.test_messaging),
        ("Stories", tester.test_stories),
        ("Contacts", tester.test_contacts),
        ("Chat Deletion", tester.test_chat_deletion),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print final results
    print("\n" + "=" * 50)
    print("📊 FINAL TEST RESULTS")
    print("=" * 50)
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    
    if failed_tests:
        print(f"\n❌ Failed test categories: {', '.join(failed_tests)}")
        return 1
    else:
        print("\n✅ All test categories passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())