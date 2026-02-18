#!/usr/bin/env python3
"""
NeonNexus Task Manager API Testing Suite
Tests all backend endpoints with authentication
"""

import requests
import sys
import json
from datetime import datetime, timezone, timedelta
import subprocess
import time

class NeonNexusAPITester:
    def __init__(self, base_url="https://neon-taskforce.preview.emergentagent.com"):
        self.base_url = base_url
        self.session_token = "demo_session_123456"  # Use existing test session
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}")
        else:
            print(f"❌ {test_name} - {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.session_token:
            test_headers['Authorization'] = f'Bearer {self.session_token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected {expected_status})"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f" - {response.text[:100]}"

            self.log_result(name, success, details)
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                return False, {}

        except Exception as e:
            self.log_result(name, False, f"Error: {str(e)}")
            return False, {}

    def create_test_user(self):
        """Create test user and session using MongoDB"""
        print("\n🔧 Creating test user and session...")
        
        timestamp = int(time.time())
        self.user_id = f"test-user-{timestamp}"
        self.session_token = f"test_session_{timestamp}"
        
        # MongoDB commands to create test user and session
        mongo_commands = f'''
use('test_database');
db.users.insertOne({{
  user_id: "{self.user_id}",
  email: "test.user.{timestamp}@example.com",
  name: "Test User {timestamp}",
  picture: "https://via.placeholder.com/150",
  xp: 0,
  level: 1,
  streak_days: 0,
  last_task_date: null,
  tasks_completed: 0,
  badges: [],
  created_at: "{datetime.now(timezone.utc).isoformat()}"
}});
db.user_sessions.insertOne({{
  user_id: "{self.user_id}",
  session_token: "{self.session_token}",
  expires_at: "{(datetime.now(timezone.utc) + timedelta(days=7)).isoformat()}",
  created_at: "{datetime.now(timezone.utc).isoformat()}"
}});
print("Test user created successfully");
'''
        
        try:
            result = subprocess.run(
                ['mongosh', '--eval', mongo_commands],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                print(f"✅ Test user created: {self.user_id}")
                print(f"✅ Session token: {self.session_token}")
                return True
            else:
                print(f"❌ Failed to create test user: {result.stderr}")
                return False
                
        except Exception as e:
            print(f"❌ Error creating test user: {str(e)}")
            return False

    def cleanup_test_data(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        cleanup_commands = '''
use('test_database');
db.users.deleteMany({email: /test\\.user\\./});
db.user_sessions.deleteMany({session_token: /test_session/});
db.tasks.deleteMany({user_id: /test-user-/});
db.categories.deleteMany({user_id: /test-user-/});
print("Test data cleaned up");
'''
        
        try:
            subprocess.run(['mongosh', '--eval', cleanup_commands], timeout=30)
            print("✅ Test data cleaned up")
        except Exception as e:
            print(f"⚠️ Cleanup warning: {str(e)}")

    def test_basic_endpoints(self):
        """Test basic API endpoints"""
        print("\n📡 Testing Basic Endpoints...")
        
        # Test root endpoint
        self.run_test("API Root", "GET", "", 200)

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication...")
        
        # Test /auth/me with valid session
        self.run_test("Get Current User", "GET", "auth/me", 200)
        
        # Test logout
        self.run_test("Logout", "POST", "auth/logout", 200)

    def test_task_endpoints(self):
        """Test task management endpoints including new Phase 3 features"""
        print("\n📋 Testing Task Management...")
        
        # Get tasks (should be empty initially)
        success, tasks = self.run_test("Get Tasks", "GET", "tasks", 200)
        
        # Create a task with subtasks (PHASE 3 FEATURE)
        task_data = {
            "title": "Deploy Application",
            "description": "Deploy the application to production",
            "priority": "high",
            "due_date": (datetime.now() + timedelta(days=1)).isoformat(),
            "alarm_enabled": True,
            "alarm_time": (datetime.now() + timedelta(hours=1)).isoformat(),
            "recurrence": "daily",
            "subtasks": [  # PHASE 3: Test subtasks in task creation
                {"title": "Run tests", "completed": False},
                {"title": "Build application", "completed": False},
                {"title": "Deploy to staging", "completed": False}
            ]
        }
        
        success, new_task = self.run_test("Create Task with Subtasks", "POST", "tasks", 200, task_data)
        
        if success and new_task:
            task_id = new_task.get('task_id')
            
            # Verify subtasks were created
            if new_task.get('subtasks') and len(new_task['subtasks']) == 3:
                print("✅ Subtasks created successfully in task")
                
                # Test subtask toggle (PHASE 3 FEATURE)
                subtask_id = new_task['subtasks'][0]['subtask_id']
                toggle_data = {"completed": True}
                self.run_test("Toggle Subtask Completion", "PUT", f"tasks/{task_id}/subtasks/{subtask_id}", 200, toggle_data)
            
            # Test search functionality
            self.run_test("Search Tasks - Deploy", "GET", "tasks?search=Deploy", 200)
            self.run_test("Search Tasks - Application", "GET", "tasks?search=Application", 200)
            
            # Test priority filter
            self.run_test("Filter Tasks by Priority - High", "GET", "tasks?priority=high", 200)
            self.run_test("Filter Tasks by Priority - Medium", "GET", "tasks?priority=medium", 200)
            
            # Update task
            update_data = {"status": "in_progress"}
            self.run_test("Update Task", "PUT", f"tasks/{task_id}", 200, update_data)
            
            # Complete task (should earn XP and create next recurring task)
            complete_data = {"status": "completed"}
            success, result = self.run_test("Complete Recurring Task", "PUT", f"tasks/{task_id}", 200, complete_data)
            
            # Verify next recurring task was created
            if success and result.get('next_recurring_task'):
                print("✅ Next recurring task created successfully")
            
            # Store task_id for reordering test
            self.created_task_id = task_id
            
            # Don't delete task yet - we need it for reordering test

    def test_category_filter(self):
        """Test category filtering (NEW FEATURE)"""
        print("\n📁 Testing Category Filtering...")
        
        # Get categories first
        success, categories = self.run_test("Get Categories", "GET", "categories", 200)
        
        if success and categories:
            # Test category filter with first available category
            category_id = categories[0].get('category_id')
            if category_id:
                self.run_test("Filter Tasks by Category", "GET", f"tasks?category_id={category_id}", 200)

    def test_category_endpoints(self):
        """Test category management endpoints"""
        print("\n📁 Testing Category Management...")
        
        # Get categories (should have preset categories)
        success, categories = self.run_test("Get Categories", "GET", "categories", 200)
        
        # Create custom category
        category_data = {
            "name": "Test Category",
            "color": "#ff0000",
            "icon": "test"
        }
        
        success, new_category = self.run_test("Create Category", "POST", "categories", 200, category_data)
        
        if success and new_category:
            category_id = new_category.get('category_id')
            
            # Delete custom category (preset categories should not be deletable)
            self.run_test("Delete Category", "DELETE", f"categories/{category_id}", 200)

    def test_stats_endpoints(self):
        """Test statistics endpoints including daily bonus (NEW FEATURE)"""
        print("\n📊 Testing Statistics...")
        
        # Get user stats (should include daily_bonus_available field)
        success, stats = self.run_test("Get Stats", "GET", "stats", 200)
        
        if success and stats:
            # Check if daily bonus fields are present (NEW FEATURE)
            if 'daily_bonus_available' in stats:
                print("✅ Daily bonus availability field present in stats")
            if 'daily_bonus_claimed' in stats:
                print("✅ Daily bonus claimed field present in stats")

    def test_template_endpoints(self):
        """Test template management endpoints (PHASE 3 FEATURE)"""
        print("\n📄 Testing Template Management...")
        
        # Get templates (should be empty initially)
        success, templates = self.run_test("Get Templates", "GET", "templates", 200)
        
        # Create a template with subtasks (PHASE 3 FEATURE)
        template_data = {
            "name": "Weekly Review Template",
            "title": "Weekly Team Review",
            "description": "Conduct weekly team review meeting",
            "priority": "medium",
            "subtasks": [
                {"title": "Prepare agenda", "completed": False},
                {"title": "Review last week's goals", "completed": False},
                {"title": "Set next week's priorities", "completed": False}
            ]
        }
        
        success, new_template = self.run_test("Create Template", "POST", "templates", 200, template_data)
        
        if success and new_template:
            template_id = new_template.get('template_id')
            
            # Verify template was created with subtasks
            if new_template.get('subtasks') and len(new_template['subtasks']) == 3:
                print("✅ Template created with subtasks successfully")
            
            # Test apply template (PHASE 3 FEATURE)
            apply_data = {
                "due_date": (datetime.now() + timedelta(days=2)).isoformat(),
                "alarm_enabled": False
            }
            success, applied_task = self.run_test("Apply Template", "POST", f"templates/{template_id}/apply", 200, apply_data)
            
            if success and applied_task:
                print("✅ Template applied successfully - task created")
                # Store applied task for cleanup
                self.applied_task_id = applied_task.get('task_id')
            
            # Delete template
            self.run_test("Delete Template", "DELETE", f"templates/{template_id}", 200)

    def test_task_reordering(self):
        """Test task reordering endpoint (PHASE 3 FEATURE)"""
        print("\n🔄 Testing Task Reordering...")
        
        # Create a second task for reordering
        task_data = {
            "title": "Second Task for Reordering",
            "description": "This task will be reordered",
            "priority": "low"
        }
        
        success, second_task = self.run_test("Create Second Task", "POST", "tasks", 200, task_data)
        
        if success and second_task and hasattr(self, 'created_task_id'):
            second_task_id = second_task.get('task_id')
            
            # Test task reordering (PHASE 3 FEATURE)
            reorder_data = {
                "task_orders": [
                    {"task_id": second_task_id, "order": 1},
                    {"task_id": self.created_task_id, "order": 2}
                ]
            }
            
            self.run_test("Reorder Tasks", "POST", "tasks/reorder", 200, reorder_data)
            
            # Clean up tasks
            self.run_test("Delete First Task", "DELETE", f"tasks/{self.created_task_id}", 200)
            self.run_test("Delete Second Task", "DELETE", f"tasks/{second_task_id}", 200)
            
            # Clean up applied task if exists
            if hasattr(self, 'applied_task_id'):
                self.run_test("Delete Applied Task", "DELETE", f"tasks/{self.applied_task_id}", 200)

    def test_daily_bonus_endpoint(self):
        """Test daily bonus endpoint (NEW FEATURE)"""
        print("\n🎁 Testing Daily Bonus...")
        
        # Try to claim daily bonus (might fail if no tasks due today)
        success, result = self.run_test("Claim Daily Bonus", "POST", "daily-bonus", 400)  # Expect 400 if no tasks due
        
        if not success:
            print("ℹ️ Daily bonus not available (no tasks due today) - this is expected")

    def test_achievement_endpoints(self):
        """Test achievement endpoints"""
        print("\n🏆 Testing Achievements...")
        
        # Get achievements
        self.run_test("Get Achievements", "GET", "achievements", 200)

    def test_alarm_endpoints(self):
        """Test alarm endpoints"""
        print("\n⏰ Testing Alarms...")
        
        # Get alarms
        self.run_test("Get Alarms", "GET", "alarms", 200)

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting NeonNexus API Test Suite - New Features Testing")
        print("=" * 50)
        print(f"Using existing session token: {self.session_token}")
        
        try:
            # Run tests (skip user creation since we have existing session)
            self.test_basic_endpoints()
            self.test_auth_endpoints()
            self.test_task_endpoints()
            self.test_template_endpoints()  # PHASE 3 FEATURE TEST
            self.test_task_reordering()     # PHASE 3 FEATURE TEST
            self.test_category_endpoints()
            self.test_category_filter()
            self.test_stats_endpoints()
            self.test_daily_bonus_endpoint()
            self.test_achievement_endpoints()
            self.test_alarm_endpoints()
            
        except Exception as e:
            print(f"❌ Test execution error: {str(e)}")
        
        # Results
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️ Some tests failed. Check details above.")
            return False

def main():
    """Main test runner"""
    tester = NeonNexusAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "total_tests": tester.tests_run,
        "passed_tests": tester.tests_passed,
        "success_rate": (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
        "test_details": tester.test_results
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())