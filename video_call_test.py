import requests
import sys
import json
from datetime import datetime

class VideoCallTester:
    def __init__(self, base_url="https://readly.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token1 = None
        self.token2 = None
        self.user1_id = None
        self.user2_id = None
        self.invitation_id = None
        self.channel_name = None
        self.tests_run = 0
        self.tests_passed = 0
        self.timestamp = datetime.now().strftime("%H%M%S")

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

    def setup_users(self):
        """Setup two users for video call testing"""
        print("\n=== Setting Up Users for Video Call Testing ===")
        
        # Register first user
        success1, response1 = self.run_test(
            "Register User 1",
            "POST",
            "auth/register",
            200,
            data={
                "name": "Alice Video",
                "email": f"alice{self.timestamp}@example.com",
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
                "name": "Bob Video",
                "email": f"bob{self.timestamp}@example.com",
                "password": "password123"
            }
        )
        
        if success2 and 'access_token' in response2:
            self.token2 = response2['access_token']
            self.user2_id = response2['user']['id']
            print(f"User 2 ID: {self.user2_id}")
        
        return success1 and success2

    def test_agora_token_generation(self):
        """Test Agora token generation"""
        print("\n=== Testing Agora Token Generation ===")
        
        success, response = self.run_test(
            "Generate Agora Token",
            "POST",
            "generate-agora-token",
            200,
            data={
                "channelName": "test_channel_123",
                "uid": self.user1_id,
                "role": 1,
                "expireTime": 3600
            },
            token=self.token1
        )
        
        if success and 'token' in response and 'appId' in response:
            print(f"✅ Token generated successfully")
            print(f"App ID: {response['appId']}")
            print(f"Channel: {response['channelName']}")
            return True
        
        return False

    def test_call_invitation(self):
        """Test call invitation system"""
        print("\n=== Testing Call Invitation ===")
        
        # Send call invitation
        success1, response1 = self.run_test(
            "Send Call Invitation",
            "POST",
            "invite-to-call",
            200,
            data={
                "to_user_id": self.user2_id,
                "call_type": "video"
            },
            token=self.token1
        )
        
        if success1 and 'invitation_id' in response1:
            self.invitation_id = response1['invitation_id']
            self.channel_name = response1['channel_name']
            print(f"Invitation ID: {self.invitation_id}")
            print(f"Channel Name: {self.channel_name}")
        
        # Get call invitations for user 2
        success2, response2 = self.run_test(
            "Get Call Invitations",
            "GET",
            "call-invitations",
            200,
            token=self.token2
        )
        
        if success2 and isinstance(response2, list) and len(response2) > 0:
            print(f"Found {len(response2)} invitations")
        
        return success1 and success2

    def test_call_response(self):
        """Test responding to call invitation"""
        print("\n=== Testing Call Response ===")
        
        if not self.invitation_id:
            print("❌ No invitation ID available")
            return False
        
        # Accept call invitation
        success, response = self.run_test(
            "Accept Call Invitation",
            "POST",
            f"respond-to-call/{self.invitation_id}",
            200,
            params={"response": "accept"},
            token=self.token2
        )
        
        if success and response.get('status') == 'accepted':
            print("✅ Call accepted successfully")
            if 'tokens' in response and 'app_id' in response:
                print("✅ Call tokens generated")
                return True
        
        return False

    def test_join_call(self):
        """Test joining a call"""
        print("\n=== Testing Join Call ===")
        
        if not self.channel_name:
            print("❌ No channel name available")
            return False
        
        success, response = self.run_test(
            "Join Call",
            "POST",
            "join-call",
            200,
            data={
                "channel_name": self.channel_name
            },
            token=self.token1
        )
        
        if success and 'token' in response and 'participants' in response:
            print(f"✅ Joined call with {len(response['participants'])} participants")
            return True
        
        return False

    def test_active_calls(self):
        """Test getting active calls"""
        print("\n=== Testing Active Calls ===")
        
        success, response = self.run_test(
            "Get Active Calls",
            "GET",
            "active-calls",
            200,
            token=self.token1
        )
        
        if success and isinstance(response, list):
            print(f"Found {len(response)} active calls")
            return True
        
        return False

    def test_call_features(self):
        """Test call features like translation and recording"""
        print("\n=== Testing Call Features ===")
        
        if not self.channel_name:
            print("❌ No channel name available")
            return False
        
        # Test translation
        success1, _ = self.run_test(
            "Enable Translation",
            "POST",
            f"enable-translation/{self.channel_name}",
            200,
            data={
                "channel_name": self.channel_name,
                "source_language": "en",
                "target_languages": ["es", "fr"],
                "enable_transcription": True
            },
            token=self.token1
        )
        
        # Test recording
        success2, _ = self.run_test(
            "Start Recording",
            "POST",
            f"start-recording/{self.channel_name}",
            200,
            token=self.token1
        )
        
        return success1 and success2

    def test_leave_call(self):
        """Test leaving a call"""
        print("\n=== Testing Leave Call ===")
        
        if not self.channel_name:
            print("❌ No channel name available")
            return False
        
        success, _ = self.run_test(
            "Leave Call",
            "POST",
            f"leave-call/{self.channel_name}",
            200,
            token=self.token1
        )
        
        return success

def main():
    print("🎥 Starting Video Call Backend Tests")
    print("=" * 50)
    
    tester = VideoCallTester()
    
    # Run all tests in sequence
    tests = [
        ("User Setup", tester.setup_users),
        ("Agora Token Generation", tester.test_agora_token_generation),
        ("Call Invitation", tester.test_call_invitation),
        ("Call Response", tester.test_call_response),
        ("Join Call", tester.test_join_call),
        ("Active Calls", tester.test_active_calls),
        ("Call Features", tester.test_call_features),
        ("Leave Call", tester.test_leave_call),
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
    print("📊 VIDEO CALL TEST RESULTS")
    print("=" * 50)
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    
    if failed_tests:
        print(f"\n❌ Failed test categories: {', '.join(failed_tests)}")
        return 1
    else:
        print("\n✅ All video call tests passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())