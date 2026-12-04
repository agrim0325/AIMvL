#!/usr/bin/env python3
"""
Test script for ML Model Registry API
Tests all endpoints to verify functionality
"""

import requests
import json
import sys
import time
from pathlib import Path

BASE_URL = "http://localhost:8000/api"
TEST_USER = "testuser_" + str(int(time.time()))
TEST_EMAIL = f"{TEST_USER}@test.com"
TEST_PASSWORD = "TestPassword123"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

def print_header(text):
    print(f"\n{Colors.BLUE}{'='*60}")
    print(f"{text}")
    print(f"{'='*60}{Colors.END}\n")

def print_success(text):
    print(f"{Colors.GREEN}✓ {text}{Colors.END}")

def print_error(text):
    print(f"{Colors.RED}✗ {text}{Colors.END}")

def print_info(text):
    print(f"{Colors.YELLOW}ℹ {text}{Colors.END}")

def test_health_check():
    """Test health check endpoint"""
    print_header("Testing Health Check")
    try:
        response = requests.get(f"{BASE_URL}/health")
        if response.status_code == 200:
            print_success("Health check passed")
            print(json.dumps(response.json(), indent=2))
            return True
        else:
            print_error(f"Health check failed with status {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Health check error: {str(e)}")
        return False

def test_registration():
    """Test user registration"""
    print_header("Testing User Registration")
    try:
        payload = {
            "username": TEST_USER,
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        }
        response = requests.post(f"{BASE_URL}/auth/register", json=payload)
        if response.status_code == 200:
            data = response.json()
            print_success(f"Registration successful for {TEST_USER}")
            print(f"  User ID: {data['user_id']}")
            print(f"  Token: {data['access_token'][:20]}...")
            return data['access_token']
        else:
            print_error(f"Registration failed: {response.status_code}")
            print(response.json())
            return None
    except Exception as e:
        print_error(f"Registration error: {str(e)}")
        return None

def test_login(username, password):
    """Test user login"""
    print_header("Testing User Login")
    try:
        payload = {
            "username": username,
            "password": password
        }
        response = requests.post(f"{BASE_URL}/auth/login", json=payload)
        if response.status_code == 200:
            data = response.json()
            print_success(f"Login successful for {username}")
            return data['access_token']
        else:
            print_error(f"Login failed: {response.status_code}")
            return None
    except Exception as e:
        print_error(f"Login error: {str(e)}")
        return None

def test_get_profile(token):
    """Test getting current user profile"""
    print_header("Testing Get User Profile")
    try:
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/users/me", headers=headers)
        if response.status_code == 200:
            data = response.json()
            print_success("Profile retrieved successfully")
            print(f"  Username: {data['username']}")
            print(f"  Email: {data['email']}")
            return True
        else:
            print_error(f"Failed to get profile: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Profile error: {str(e)}")
        return False

def test_create_repository(token):
    """Test creating a repository"""
    print_header("Testing Repository Creation")
    try:
        headers = {"Authorization": f"Bearer {token}"}
        payload = {
            "name": f"test-model-{int(time.time())}",
            "description": "Test model repository",
            "framework": "PyTorch",
            "tags": "test,sample",
            "problem_statement": "Image classification",
            "input_format": "RGB images [N, 3, 224, 224]",
            "output_format": "Class predictions",
            "example_usage": "model = torch.load('model.pt')\noutput = model(x)"
        }
        response = requests.post(f"{BASE_URL}/repositories", json=payload, headers=headers)
        if response.status_code == 201:
            data = response.json()
            print_success("Repository created successfully")
            print(f"  Repository ID: {data['id']}")
            print(f"  Name: {data['name']}")
            print(f"  Framework: {data['framework']}")
            return data['id']
        else:
            print_error(f"Repository creation failed: {response.status_code}")
            print(response.json())
            return None
    except Exception as e:
        print_error(f"Repository creation error: {str(e)}")
        return None

def test_list_repositories():
    """Test listing repositories"""
    print_header("Testing List Repositories")
    try:
        response = requests.get(f"{BASE_URL}/repositories?page=1&per_page=10")
        if response.status_code == 200:
            data = response.json()
            print_success("Repositories listed successfully")
            print(f"  Total repositories: {data['total']}")
            print(f"  Repositories on page: {len(data['items'])}")
            if data['items']:
                print(f"  First repository: {data['items'][0]['name']}")
            return True
        else:
            print_error(f"List repositories failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"List repositories error: {str(e)}")
        return False

def test_get_repository(repo_id):
    """Test getting repository details"""
    print_header("Testing Get Repository Details")
    try:
        response = requests.get(f"{BASE_URL}/repositories/{repo_id}")
        if response.status_code == 200:
            data = response.json()
            print_success("Repository details retrieved")
            print(f"  Name: {data['name']}")
            print(f"  Framework: {data['framework']}")
            print(f"  Owner: {data['owner']['username']}")
            print(f"  Versions: {len(data['versions'])}")
            return True
        else:
            print_error(f"Get repository failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Get repository error: {str(e)}")
        return False

def test_search_repositories():
    """Test searching repositories"""
    print_header("Testing Repository Search")
    try:
        response = requests.get(f"{BASE_URL}/repositories/search", 
                              params={"q": "test", "framework": "PyTorch"})
        if response.status_code == 200:
            data = response.json()
            print_success("Repository search successful")
            print(f"  Total results: {data['total']}")
            print(f"  Results on page: {len(data['items'])}")
            return True
        else:
            print_error(f"Repository search failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Repository search error: {str(e)}")
        return False

def test_update_profile(token):
    """Test updating user profile"""
    print_header("Testing Update User Profile")
    try:
        headers = {"Authorization": f"Bearer {token}"}
        payload = {"bio": "This is a test bio for ML Model Registry"}
        response = requests.patch(f"{BASE_URL}/users/me", json=payload, headers=headers)
        if response.status_code == 200:
            data = response.json()
            print_success("Profile updated successfully")
            print(f"  Bio: {data.get('bio', 'N/A')}")
            return True
        else:
            print_error(f"Profile update failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Profile update error: {str(e)}")
        return False

def test_get_stats():
    """Test getting registry statistics"""
    print_header("Testing Get Statistics")
    try:
        response = requests.get(f"{BASE_URL}/stats")
        if response.status_code == 200:
            data = response.json()
            print_success("Statistics retrieved successfully")
            print(f"  Total repositories: {data['repositories']}")
            print(f"  Total model versions: {data['model_versions']}")
            print(f"  Total users: {data['users']}")
            return True
        else:
            print_error(f"Get statistics failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Get statistics error: {str(e)}")
        return False

def main():
    """Run all tests"""
    print(f"\n{Colors.BLUE}ML Model Registry API Test Suite{Colors.END}")
    print(f"Base URL: {BASE_URL}\n")

    results = []

    # Test health check
    results.append(("Health Check", test_health_check()))

    # Test registration
    token = test_registration()
    results.append(("User Registration", token is not None))

    if token:
        # Test login
        login_token = test_login(TEST_USER, TEST_PASSWORD)
        results.append(("User Login", login_token is not None))

        # Use login token for remaining tests
        if login_token:
            token = login_token

        # Test profile
        results.append(("Get User Profile", test_get_profile(token)))

        # Test update profile
        results.append(("Update User Profile", test_update_profile(token)))

        # Test create repository
        repo_id = test_create_repository(token)
        results.append(("Create Repository", repo_id is not None))

        if repo_id:
            # Test get repository
            results.append(("Get Repository Details", test_get_repository(repo_id)))

    # Test list repositories
    results.append(("List Repositories", test_list_repositories()))

    # Test search repositories
    results.append(("Search Repositories", test_search_repositories()))

    # Test statistics
    results.append(("Get Statistics", test_get_stats()))

    # Print summary
    print_header("Test Summary")
    passed = sum(1 for _, result in results if result)
    total = len(results)

    for test_name, result in results:
        status = f"{Colors.GREEN}PASSED{Colors.END}" if result else f"{Colors.RED}FAILED{Colors.END}"
        print(f"  {test_name}: {status}")

    print(f"\nTotal: {passed}/{total} tests passed")

    if passed == total:
        print(f"{Colors.GREEN}All tests passed!{Colors.END}\n")
        return 0
    else:
        print(f"{Colors.RED}Some tests failed!{Colors.END}\n")
        return 1

if __name__ == "__main__":
    try:
        exit_code = main()
        sys.exit(exit_code)
    except KeyboardInterrupt:
        print("\n\nTests interrupted by user")
        sys.exit(1)
    except Exception as e:
        print_error(f"Unexpected error: {str(e)}")
        sys.exit(1)
