"""
API Response Time Testing Script
Tests all backend endpoints and measures response times
Results are saved to api_response_times_report.txt
"""

import requests
import time
import json
from datetime import datetime
from typing import Dict, List, Tuple, Optional

# Configuration
BASE_URL = "http://localhost:8000"
API_BASE = f"{BASE_URL}/api"

# Test credentials - update these with valid credentials
TEST_EMAIL = "deepa.k@asjewels.com"
TEST_PASSWORD = "Universe@8282"

# Color codes for terminal output
class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'


class APITester:
    def __init__(self):
        self.token = None
        self.results = []
        self.test_ids = {
            "party_id": "PRT-0001",
            "lead_id": "PRT-0144",
            "hunter_id": "HNT-002",
            "territory_id": "TER-008",

        }  # Store IDs from responses for dependent tests
        
    def authenticate(self) -> bool:
        """Login and get JWT token"""
        print(f"\n{Colors.BLUE}=== Authenticating ==={Colors.RESET}")
        try:
            response = requests.post(
                f"{API_BASE}/auth/login",
                json={"email": TEST_EMAIL, "password": TEST_PASSWORD},
                timeout=10
            )
            if response.status_code == 200:
                data = response.json()
                self.token = data.get("access_token")
                print(f"{Colors.GREEN}✓ Authentication successful{Colors.RESET}")
                return True
            else:
                print(f"{Colors.RED}✗ Authentication failed: {response.status_code}{Colors.RESET}")
                return False
        except Exception as e:
            print(f"{Colors.RED}✗ Authentication error: {str(e)}{Colors.RESET}")
            return False
    
    def get_headers(self) -> Dict[str, str]:
        """Get request headers with auth token"""
        headers = {"Content-Type": "application/json"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers
    
    def test_endpoint(
        self,
        method: str,
        path: str,
        name: str,
        body: Optional[Dict] = None,
        params: Optional[Dict] = None,
        requires_auth: bool = True,
        skip: bool = False,
        skip_reason: str = ""
    ) -> Tuple[bool, float, int, str]:
        """
        Test a single endpoint and return (success, response_time, status_code, message)
        """
        if skip:
            return (False, 0, 0, f"SKIPPED: {skip_reason}")
        
        url = f"{API_BASE}{path}"
        headers = self.get_headers() if requires_auth else {"Content-Type": "application/json"}
        
        try:
            start_time = time.time()
            
            if method == "GET":
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == "POST":
                response = requests.post(url, headers=headers, json=body, timeout=30)
            elif method == "PUT":
                response = requests.put(url, headers=headers, json=body, timeout=30)
            elif method == "DELETE":
                response = requests.delete(url, headers=headers, params=params, timeout=30)
            else:
                return (False, 0, 0, f"Unknown method: {method}")
            
            response_time = (time.time() - start_time) * 1000  # Convert to ms
            
            success = response.status_code < 400
            message = "OK" if success else response.text[:100]
            
            # Store IDs from successful responses for dependent tests
            if success and response.status_code == 200:
                try:
                    data = response.json()
                    # Store various ID patterns
                    if isinstance(data, list) and len(data) > 0:
                        item = data[0]
                        self._extract_ids(item, name)
                    elif isinstance(data, dict):
                        self._extract_ids(data, name)
                except:
                    pass
            
            return (success, response_time, response.status_code, message)
            
        except requests.exceptions.Timeout:
            return (False, 30000, 0, "TIMEOUT (>30s)")
        except requests.exceptions.ConnectionError:
            return (False, 0, 0, "CONNECTION ERROR - Server not running?")
        except Exception as e:
            return (False, 0, 0, f"ERROR: {str(e)}")
    
    def _extract_ids(self, data: Dict, endpoint_name: str):
        """Extract common ID patterns from response data"""
        id_fields = [
            'so_id', 'sol_id', 'lead_id', 'hunter_id', 'customer_id', 
            'party_id', 'product_id', 'territory_id', 'manager_id',
            'variant_sku', 'sinv_id', 'id'
        ]
        for field in id_fields:
            if field in data and data[field]:
                self.test_ids[field] = data[field]
    
    def run_all_tests(self):
        """Run all API endpoint tests"""
        print(f"\n{Colors.BLUE}{'='*70}{Colors.RESET}")
        print(f"{Colors.BLUE}Starting API Response Time Tests{Colors.RESET}")
        print(f"{Colors.BLUE}{'='*70}{Colors.RESET}\n")
        
        # Define all endpoints to test
        endpoints = [
            # ===== AUTH =====
            ("POST", "/auth/login", "Auth - Login", {"email": TEST_EMAIL, "password": TEST_PASSWORD}, None, False),
            ("GET", "/auth/me/profile", "Auth - Get Profile", None, None, True),
            
            # ===== DASHBOARD =====
            ("GET", "/dashboard/stats", "Dashboard - Stats", None, None, True),
            
            # ===== LEADS =====
            ("GET", "/leads", "Leads - List All", None, {"limit": 50}, True),
            ("GET", "/leads/pipeline", "Leads - Pipeline", None, None, True),
            ("GET", "/leads/pipeline-summary", "Leads - Pipeline Summary", None, None, True),
            ("GET", "/leads/stale", "Leads - Stale Leads", None, None, True),
            ("GET", "/leads/form-options", "Leads - Form Options", None, None, True),
            
            # ===== ORDERS =====
            ("GET", "/orders", "Orders - List All", None, {"limit": 50}, True),
            
            # ===== PRODUCTS =====
            ("GET", "/products", "Products - List All", None, {"limit": 50}, True),
            
            # ===== CUSTOMERS =====
            ("GET", "/customers", "Customers - List All", None, None, True),
            
            # ===== HUNTERS =====
            ("GET", "/hunters", "Hunters - List All", None, None, True),
            
            # ===== TERRITORIES =====
            ("GET", "/territories", "Territories - List All", None, None, True),
            ("GET", "/territories/map-data", "Territories - Map Data", None, None, True),
            
            # ===== ANALYTICS =====
            ("GET", "/analytics/hunter-performance", "Analytics - Hunter Performance", None, None, True),
            ("GET", "/analytics/territory-performance", "Analytics - Territory Performance", None, None, True),
            ("GET", "/analytics/order-summary", "Analytics - Order Summary", None, None, True),
            ("GET", "/analytics/product-performance", "Analytics - Product Performance", None, None, True),
            
            # ===== ACTIVITY =====
            ("GET", "/activity/activity-log", "Activity - Log", None, {"limit": 50}, True),
            
            # ===== NOTES =====
            ("GET", "/notes", "Notes - List", None, {"entity_type": "ORDER"}, True),
            
            # ===== ASSIGNMENTS =====
            ("GET", "/hunter-assignments", "Assignments - List", None, None, True),
            
            # ===== DISCOUNT RULES =====
            ("GET", "/discount-rules", "Discount Rules - List", None, None, True),
            ("GET", "/discount-exceptions", "Discount Exceptions - List", None, None, True),
            
            # ===== SYSTEM =====
            ("GET", "/notifications", "System - Notifications", None, None, True),
            ("GET", "/notifications/unread-count", "System - Unread Count", None, None, True),
            
            # ===== VISITS =====
            ("GET", "/visits/recent", "Visits - Recent", None, None, True),
        ]
        
        # Run tests
        for i, endpoint_data in enumerate(endpoints, 1):
            method, path, name = endpoint_data[0], endpoint_data[1], endpoint_data[2]
            body = endpoint_data[3] if len(endpoint_data) > 3 else None
            params = endpoint_data[4] if len(endpoint_data) > 4 else None
            requires_auth = endpoint_data[5] if len(endpoint_data) > 5 else True
            
            print(f"[{i}/{len(endpoints)}] Testing: {name}...", end=" ")
            
            success, response_time, status_code, message = self.test_endpoint(
                method, path, name, body, params, requires_auth
            )
            
            self.results.append({
                "name": name,
                "method": method,
                "path": path,
                "success": success,
                "response_time": response_time,
                "status_code": status_code,
                "message": message
            })
            
            # Print result
            if success:
                color = Colors.GREEN if response_time < 1000 else Colors.YELLOW
                print(f"{color}✓ {response_time:.0f}ms (HTTP {status_code}){Colors.RESET}")
            else:
                print(f"{Colors.RED}✗ {message}{Colors.RESET}")
            
            # Small delay between requests
            time.sleep(0.1)
        
        # Test detail endpoints if we have IDs
        self._test_detail_endpoints()
    
    def _test_detail_endpoints(self):
        """Test detail endpoints using IDs from list responses"""
        print(f"\n{Colors.BLUE}=== Testing Detail Endpoints ==={Colors.RESET}\n")
        
        detail_tests = []
        
        # Add detail endpoint tests based on available IDs
        if 'so_id' in self.test_ids:
            so_id = self.test_ids['so_id']
            detail_tests.extend([
                ("GET", f"/orders/{so_id}", f"Orders - Get Detail ({so_id})"),
                ("GET", f"/orders/{so_id}/activity-log", f"Orders - Activity Log ({so_id})"),
                ("GET", f"/v1/orders/{so_id}/review-flags", f"Orders - Review Flags ({so_id})"),
            ])
        
        if 'lead_id' in self.test_ids:
            lead_id = self.test_ids['lead_id']
            detail_tests.extend([
                ("GET", f"/leads/{lead_id}", f"Leads - Get Detail ({lead_id})"),
                ("GET", f"/leads/{lead_id}/recommended-hunters", f"Leads - Recommended Hunters ({lead_id})"),
            ])
        
        if 'hunter_id' in self.test_ids:
            hunter_id = self.test_ids['hunter_id']
            detail_tests.extend([
                ("GET", f"/hunters/{hunter_id}", f"Hunters - Get Detail ({hunter_id})"),
                ("GET", f"/hunters/{hunter_id}/leads", f"Hunters - Get Leads ({hunter_id})"),
            ])
        
        if 'product_id' in self.test_ids:
            product_id = self.test_ids['product_id']
            detail_tests.extend([
                ("GET", f"/products/{product_id}", f"Products - Get Detail ({product_id})"),
                ("GET", f"/products/{product_id}/variants", f"Products - Get Variants ({product_id})"),
            ])
        
        if 'customer_id' in self.test_ids:
            customer_id = self.test_ids['customer_id']
            detail_tests.append(
                ("GET", f"/customers/{customer_id}", f"Customers - Get Detail ({customer_id})")
            )
        
        if 'territory_id' in self.test_ids:
            territory_id = self.test_ids['territory_id']
            detail_tests.append(
                ("GET", f"/territories/{territory_id}", f"Territories - Get Detail ({territory_id})")
            )
        
        # Run detail tests
        for i, (method, path, name) in enumerate(detail_tests, 1):
            print(f"[{i}/{len(detail_tests)}] Testing: {name}...", end=" ")
            
            success, response_time, status_code, message = self.test_endpoint(
                method, path, name
            )
            
            self.results.append({
                "name": name,
                "method": method,
                "path": path,
                "success": success,
                "response_time": response_time,
                "status_code": status_code,
                "message": message
            })
            
            if success:
                color = Colors.GREEN if response_time < 1000 else Colors.YELLOW
                print(f"{color}✓ {response_time:.0f}ms (HTTP {status_code}){Colors.RESET}")
            else:
                print(f"{Colors.RED}✗ {message}{Colors.RESET}")
            
            time.sleep(0.1)
    
    def generate_report(self, filename: str = "api_response_times_report.txt"):
        """Generate detailed report and save to file"""
        print(f"\n{Colors.BLUE}{'='*70}{Colors.RESET}")
        print(f"{Colors.BLUE}Generating Report{Colors.RESET}")
        print(f"{Colors.BLUE}{'='*70}{Colors.RESET}\n")
        
        # Calculate statistics
        successful = [r for r in self.results if r["success"]]
        failed = [r for r in self.results if not r["success"]]
        
        total_tests = len(self.results)
        success_count = len(successful)
        fail_count = len(failed)
        success_rate = (success_count / total_tests * 100) if total_tests > 0 else 0
        
        response_times = [r["response_time"] for r in successful]
        avg_time = sum(response_times) / len(response_times) if response_times else 0
        min_time = min(response_times) if response_times else 0
        max_time = max(response_times) if response_times else 0
        
        # Sort by response time
        sorted_results = sorted(self.results, key=lambda x: x["response_time"], reverse=True)
        
        # Generate report content
        report_lines = []
        report_lines.append("="*80)
        report_lines.append("API RESPONSE TIME TEST REPORT")
        report_lines.append("="*80)
        report_lines.append(f"\nGenerated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        report_lines.append(f"Base URL: {BASE_URL}")
        report_lines.append(f"\n{'='*80}")
        report_lines.append("SUMMARY")
        report_lines.append("="*80)
        report_lines.append(f"Total Endpoints Tested: {total_tests}")
        report_lines.append(f"Successful: {success_count} ({success_rate:.1f}%)")
        report_lines.append(f"Failed: {fail_count} ({100-success_rate:.1f}%)")
        report_lines.append(f"\nResponse Time Statistics (Successful Requests):")
        report_lines.append(f"  Average: {avg_time:.2f}ms")
        report_lines.append(f"  Minimum: {min_time:.2f}ms")
        report_lines.append(f"  Maximum: {max_time:.2f}ms")
        
        # Performance categories
        fast = len([r for r in successful if r["response_time"] < 100])
        moderate = len([r for r in successful if 100 <= r["response_time"] < 500])
        slow = len([r for r in successful if 500 <= r["response_time"] < 1000])
        very_slow = len([r for r in successful if r["response_time"] >= 1000])
        
        report_lines.append(f"\nPerformance Breakdown:")
        report_lines.append(f"  Fast (<100ms): {fast}")
        report_lines.append(f"  Moderate (100-500ms): {moderate}")
        report_lines.append(f"  Slow (500-1000ms): {slow}")
        report_lines.append(f"  Very Slow (>1000ms): {very_slow}")
        
        # Detailed results
        report_lines.append(f"\n{'='*80}")
        report_lines.append("DETAILED RESULTS (Sorted by Response Time)")
        report_lines.append("="*80)
        report_lines.append(f"\n{'Rank':<6} {'Method':<8} {'Status':<8} {'Time (ms)':<12} {'Endpoint':<50}")
        report_lines.append("-"*80)
        
        for i, result in enumerate(sorted_results, 1):
            status = "✓ PASS" if result["success"] else "✗ FAIL"
            time_str = f"{result['response_time']:.2f}" if result["success"] else "N/A"
            report_lines.append(
                f"{i:<6} {result['method']:<8} {status:<8} {time_str:<12} {result['name']:<50}"
            )
        
        # Failed endpoints detail
        if failed:
            report_lines.append(f"\n{'='*80}")
            report_lines.append("FAILED ENDPOINTS DETAIL")
            report_lines.append("="*80)
            for result in failed:
                report_lines.append(f"\n{result['method']} {result['path']}")
                report_lines.append(f"  Name: {result['name']}")
                report_lines.append(f"  Status Code: {result['status_code']}")
                report_lines.append(f"  Message: {result['message']}")
        
        # Top 10 slowest endpoints
        report_lines.append(f"\n{'='*80}")
        report_lines.append("TOP 10 SLOWEST ENDPOINTS")
        report_lines.append("="*80)
        slowest = [r for r in sorted_results if r["success"]][:10]
        for i, result in enumerate(slowest, 1):
            report_lines.append(
                f"{i}. {result['name']}: {result['response_time']:.2f}ms ({result['method']} {result['path']})"
            )
        
        # Top 10 fastest endpoints
        report_lines.append(f"\n{'='*80}")
        report_lines.append("TOP 10 FASTEST ENDPOINTS")
        report_lines.append("="*80)
        fastest = sorted([r for r in self.results if r["success"]], key=lambda x: x["response_time"])[:10]
        for i, result in enumerate(fastest, 1):
            report_lines.append(
                f"{i}. {result['name']}: {result['response_time']:.2f}ms ({result['method']} {result['path']})"
            )
        
        report_lines.append(f"\n{'='*80}")
        report_lines.append("END OF REPORT")
        report_lines.append("="*80)
        
        # Write to file
        report_content = "\n".join(report_lines)
        with open(filename, "w", encoding="utf-8") as f:
            f.write(report_content)
        
        # Print summary to console
        print(f"\n{Colors.GREEN}Report saved to: {filename}{Colors.RESET}")
        print(f"\nQuick Summary:")
        print(f"  Total Tests: {total_tests}")
        print(f"  Success Rate: {success_rate:.1f}%")
        print(f"  Average Response Time: {avg_time:.2f}ms")
        print(f"  Slowest Endpoint: {sorted_results[0]['name']} ({sorted_results[0]['response_time']:.2f}ms)")
        
        return filename


def main():
    """Main execution function"""
    print(f"\n{Colors.BLUE}{'='*70}{Colors.RESET}")
    print(f"{Colors.BLUE}StackLogix API Response Time Tester{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*70}{Colors.RESET}")
    
    # Check if server is running
    try:
        response = requests.get(BASE_URL, timeout=5)
        print(f"{Colors.GREEN}✓ Server is running at {BASE_URL}{Colors.RESET}")
    except:
        print(f"{Colors.RED}✗ Cannot connect to server at {BASE_URL}{Colors.RESET}")
        print(f"{Colors.YELLOW}Please ensure the backend server is running.{Colors.RESET}")
        return
    
    # Create tester instance
    tester = APITester()
    
    # Authenticate
    if not tester.authenticate():
        print(f"\n{Colors.RED}Authentication failed. Please check credentials in the script.{Colors.RESET}")
        print(f"Update TEST_EMAIL and TEST_PASSWORD variables at the top of the script.")
        return
    
    # Run all tests
    tester.run_all_tests()
    
    # Generate report
    report_file = tester.generate_report()
    
    print(f"\n{Colors.GREEN}{'='*70}{Colors.RESET}")
    print(f"{Colors.GREEN}Testing Complete!{Colors.RESET}")
    print(f"{Colors.GREEN}{'='*70}{Colors.RESET}\n")


if __name__ == "__main__":
    main()
