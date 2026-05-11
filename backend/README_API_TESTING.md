# API Response Time Testing

This document explains how to use the API response time testing script.

## Overview

The `test_api_response_times.py` script tests all backend API endpoints and measures their response times. It generates a comprehensive report saved to `api_response_times_report.txt`.

## Prerequisites

1. **Backend server must be running**
   ```bash
   cd backend
   python -m uvicorn app.stakc_loic_manager.main:app --reload
   ```

2. **Install requests library** (if not already installed)
   ```bash
   pip install requests
   ```

3. **Valid test credentials**
   - Update `TEST_EMAIL` and `TEST_PASSWORD` in the script with valid manager credentials

## Usage

### Basic Usage

```bash
cd backend
python test_api_response_times.py
```

### What It Tests

The script tests:
- ✅ **Authentication** endpoints (login, profile)
- ✅ **Dashboard** stats
- ✅ **Leads** (list, pipeline, stale leads, form options)
- ✅ **Orders** (list, detail, activity log, review flags)
- ✅ **Products** (list, detail, variants)
- ✅ **Customers** (list, detail)
- ✅ **Hunters** (list, detail, leads)
- ✅ **Territories** (list, detail, map data)
- ✅ **Analytics** (hunter/territory/order/product performance)
- ✅ **Activity Log**
- ✅ **Notes**
- ✅ **Assignments**
- ✅ **Discount Rules & Exceptions**
- ✅ **Notifications**
- ✅ **Visits**

### Output

The script provides:

1. **Console Output** - Real-time test results with color-coded status
   - 🟢 Green: Fast response (<1000ms)
   - 🟡 Yellow: Slow response (≥1000ms)
   - 🔴 Red: Failed request

2. **Text Report** - Detailed report saved to `api_response_times_report.txt` containing:
   - Summary statistics (total tests, success rate, avg/min/max response times)
   - Performance breakdown (fast/moderate/slow/very slow)
   - Detailed results sorted by response time
   - Failed endpoints with error details
   - Top 10 slowest endpoints
   - Top 10 fastest endpoints

## Report Structure

```
================================================================================
API RESPONSE TIME TEST REPORT
================================================================================

Generated: 2026-05-11 15:06:30
Base URL: http://localhost:8000

================================================================================
SUMMARY
================================================================================
Total Endpoints Tested: 45
Successful: 42 (93.3%)
Failed: 3 (6.7%)

Response Time Statistics (Successful Requests):
  Average: 234.56ms
  Minimum: 12.34ms
  Maximum: 1234.56ms

Performance Breakdown:
  Fast (<100ms): 15
  Moderate (100-500ms): 20
  Slow (500-1000ms): 5
  Very Slow (>1000ms): 2

================================================================================
DETAILED RESULTS (Sorted by Response Time)
================================================================================
[Full list of all endpoints with response times]

================================================================================
FAILED ENDPOINTS DETAIL
================================================================================
[Details of any failed endpoints]

================================================================================
TOP 10 SLOWEST ENDPOINTS
================================================================================
[List of slowest endpoints]

================================================================================
TOP 10 FASTEST ENDPOINTS
================================================================================
[List of fastest endpoints]
```

## Configuration

Edit these variables at the top of `test_api_response_times.py`:

```python
BASE_URL = "http://localhost:8000"  # Change if server runs on different port
TEST_EMAIL = "manager@stacklogix.com"  # Your test manager email
TEST_PASSWORD = "password123"  # Your test manager password
```

## Performance Guidelines

- **Fast**: <100ms - Excellent
- **Moderate**: 100-500ms - Good
- **Slow**: 500-1000ms - Acceptable but could be optimized
- **Very Slow**: >1000ms - Needs optimization

## Troubleshooting

### "Cannot connect to server"
- Ensure backend server is running on the correct port
- Check `BASE_URL` in the script matches your server

### "Authentication failed"
- Verify `TEST_EMAIL` and `TEST_PASSWORD` are correct
- Ensure the user exists in the database
- Check the user has manager role

### "CONNECTION ERROR"
- Backend server is not running
- Firewall blocking the connection
- Wrong port number

### Timeout Errors
- Endpoint takes >30 seconds to respond
- Database query might be slow
- Check database connection

## Advanced Usage

### Testing Specific Endpoints Only

Edit the `endpoints` list in the `run_all_tests()` method to include only the endpoints you want to test.

### Changing Timeout

Modify the `timeout` parameter in the `test_endpoint()` method:

```python
response = requests.get(url, headers=headers, params=params, timeout=30)  # Change 30 to desired seconds
```

### Custom Report Filename

```python
tester.generate_report("custom_report_name.txt")
```

## Example Output

```
======================================================================
StackLogix API Response Time Tester
======================================================================
✓ Server is running at http://localhost:8000

=== Authenticating ===
✓ Authentication successful

======================================================================
Starting API Response Time Tests
======================================================================

[1/45] Testing: Auth - Login... ✓ 145ms (HTTP 200)
[2/45] Testing: Auth - Get Profile... ✓ 23ms (HTTP 200)
[3/45] Testing: Dashboard - Stats... ✓ 456ms (HTTP 200)
...

=== Testing Detail Endpoints ===

[1/8] Testing: Orders - Get Detail (SO-2024-001)... ✓ 234ms (HTTP 200)
...

======================================================================
Generating Report
======================================================================

✓ Report saved to: api_response_times_report.txt

Quick Summary:
  Total Tests: 45
  Success Rate: 95.6%
  Average Response Time: 234.56ms
  Slowest Endpoint: Analytics - Hunter Performance (1234.56ms)

======================================================================
Testing Complete!
======================================================================
```

## Notes

- The script automatically extracts IDs from list responses to test detail endpoints
- Small delays (100ms) are added between requests to avoid overwhelming the server
- Failed authentication will stop the test suite
- The script is safe to run multiple times
