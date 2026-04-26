#!/usr/bin/env python3
"""
Market Analytics API Test Script
Tests all endpoints of the market analytics system

Usage:
    python test_market_api.py
    python test_market_api.py --commodity Rice --state Maharashtra
"""

import requests
import json
import sys
import argparse
from datetime import datetime

# Configuration
BASE_URL = "http://localhost:5002/api/ml/market"
TIMEOUT = 30

# Colors for terminal output
class Colors:
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def print_header(text):
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'='*60}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{text}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{'='*60}{Colors.ENDC}\n")

def print_success(text):
    print(f"{Colors.OKGREEN}✓ {text}{Colors.ENDC}")

def print_error(text):
    print(f"{Colors.FAIL}✗ {text}{Colors.ENDC}")

def print_info(text):
    print(f"{Colors.OKCYAN}ℹ {text}{Colors.ENDC}")

def print_response(response_data):
    print(json.dumps(response_data, indent=2))

def test_endpoint(name, method, endpoint, params=None, json_data=None):
    """Test a single API endpoint"""
    print(f"\n{Colors.BOLD}Testing: {name}{Colors.ENDC}")
    print(f"Endpoint: {method} {endpoint}")
    
    try:
        if method == "GET":
            response = requests.get(
                f"{BASE_URL}{endpoint}",
                params=params,
                timeout=TIMEOUT
            )
        elif method == "POST":
            response = requests.post(
                f"{BASE_URL}{endpoint}",
                json=json_data,
                timeout=TIMEOUT
            )
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success') or 'data' in data or 'gainers' in data:
                print_success(f"Response received ({response.status_code})")
                return data
            else:
                print_error(f"Unexpected response format")
                print_response(data)
                return None
        else:
            print_error(f"HTTP {response.status_code}: {response.text}")
            return None
    
    except requests.exceptions.ConnectionError:
        print_error(f"Connection error. Is the server running on {BASE_URL}?")
        return None
    except requests.exceptions.Timeout:
        print_error(f"Request timeout after {TIMEOUT}s")
        return None
    except Exception as e:
        print_error(f"Error: {str(e)}")
        return None

def main():
    parser = argparse.ArgumentParser(
        description='Test Market Analytics API endpoints'
    )
    parser.add_argument('--commodity', default='Rice', help='Commodity to test (default: Rice)')
    parser.add_argument('--state', default='Maharashtra', help='State to test')
    parser.add_argument('--days', type=int, default=7, help='Number of days for analysis')
    parser.add_argument('--export', action='store_true', help='Export results to JSON')
    
    args = parser.parse_args()
    
    print_header("🌾 CropConnect Market Analytics API Test Suite")
    print(f"Base URL: {BASE_URL}")
    print(f"Testing Commodity: {args.commodity}")
    print(f"Testing State: {args.state}")
    print(f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # Test results
    results = {
        'timestamp': datetime.now().isoformat(),
        'commodity': args.commodity,
        'state': args.state,
        'tests': {}
    }
    
    # Test 1: Fetch Commodity Data
    print_header("Test 1: Fetch Real-Time Commodity Data")
    result = test_endpoint(
        "Fetch commodity data",
        "GET",
        "/commodity/fetch",
        params={
            'commodity': args.commodity,
            'state': args.state,
            'limit': 50
        }
    )
    results['tests']['fetch_commodity'] = {'success': result is not None}
    if result:
        print_info(f"Fetched {result.get('count', 0)} records")
    
    # Test 2: Top Gainers & Losers
    print_header("Test 2: Top Gainers & Losers")
    result = test_endpoint(
        "Get gainers and losers",
        "GET",
        "/gainers-losers",
        params={'days': args.days}
    )
    results['tests']['gainers_losers'] = {'success': result is not None}
    if result:
        gainers = result.get('gainers', [])
        losers = result.get('losers', [])
        print_info(f"Top {len(gainers)} Gainers: {[g.get('commodity', 'N/A') for g in gainers[:3]]}")
        print_info(f"Top {len(losers)} Losers: {[l.get('commodity', 'N/A') for l in losers[:3]]}")
    
    # Test 3: Historical Data
    print_header("Test 3: Historical Price Data (90 days)")
    result = test_endpoint(
        "Get commodity history",
        "GET",
        f"/commodity/{args.commodity}/history",
        params={'days': 90, 'state': args.state}
    )
    results['tests']['historical_data'] = {'success': result is not None}
    if result:
        data_points = result.get('count', 0)
        print_info(f"Retrieved {data_points} historical data points")
        if data_points > 0:
            prices = [d.get('modal_price') for d in result.get('data', [])]
            if prices:
                print_info(f"Price range: ₹{min(prices):.2f} - ₹{max(prices):.2f}")
    
    # Test 4: State Comparison
    print_header("Test 4: State-wise Price Comparison")
    result = test_endpoint(
        "Get state comparison",
        "GET",
        f"/commodity/{args.commodity}/state-comparison",
        params={'days': 30}
    )
    results['tests']['state_comparison'] = {'success': result is not None}
    if result:
        states = result.get('states', [])
        print_info(f"Comparison across {len(states)} states")
        if states:
            for state in states[:3]:
                print_info(f"  {state.get('_id', 'N/A')}: ₹{state.get('avg_modal_price', 0):.2f} (±₹{state.get('max_price', 0) - state.get('min_price', 0):.2f})")
    
    # Test 5: Seasonal Analytics
    print_header("Test 5: Seasonal Price Patterns")
    result = test_endpoint(
        "Get seasonal analytics",
        "GET",
        f"/commodity/{args.commodity}/seasonal",
        params={'years': 3}
    )
    results['tests']['seasonal_analytics'] = {'success': result is not None}
    if result:
        seasonal_data = result.get('seasonal_data', [])
        print_info(f"Analyzed {len(seasonal_data)} months of seasonal data")
        if seasonal_data:
            best_month = max(seasonal_data, key=lambda x: x.get('avg_modal_price', 0))
            worst_month = min(seasonal_data, key=lambda x: x.get('avg_modal_price', 0))
            print_info(f"Best month: {best_month.get('month', 'N/A')} (₹{best_month.get('avg_modal_price', 0):.2f})")
            print_info(f"Worst month: {worst_month.get('month', 'N/A')} (₹{worst_month.get('avg_modal_price', 0):.2f})")
    
    # Test 6: Price Prediction
    print_header("Test 6: Price Prediction (7-day)")
    result = test_endpoint(
        "Get price prediction",
        "GET",
        f"/predict/{args.commodity}",
        params={'days': 7, 'state': args.state}
    )
    results['tests']['price_prediction'] = {'success': result is not None}
    if result:
        data = result.get('data', {})
        current = data.get('current_price', 0)
        predictions = data.get('predictions', [])
        volatility = data.get('volatility', 0)
        confidence = data.get('confidence_score', 0)
        
        print_info(f"Current price: ₹{current:.2f}")
        print_info(f"Volatility: {volatility:.2f}%")
        print_info(f"Average confidence: {confidence*100:.1f}%")
        
        if predictions:
            final_pred = predictions[-1]
            change = ((final_pred.get('predicted_price', 0) - current) / current) * 100 if current > 0 else 0
            print_info(f"7-day prediction: ₹{final_pred.get('predicted_price', 0):.2f} ({change:+.1f}%)")
    
    # Test 7: AI Recommendation
    print_header("Test 7: AI Trading Recommendation")
    if result and 'data' in result:
        data = result['data']
        current_price = data.get('current_price', 2500)
        predicted_price = data.get('predictions', [{}])[-1].get('predicted_price', 2500)
        volatility = data.get('volatility', 8.5)
        
        rec_result = test_endpoint(
            "Get AI recommendation",
            "POST",
            f"/recommendation/{args.commodity}",
            json_data={
                'current_price': current_price,
                'predicted_price': predicted_price,
                'volatility': volatility
            }
        )
        results['tests']['ai_recommendation'] = {'success': rec_result is not None}
        
        if rec_result and 'recommendation' in rec_result:
            rec = rec_result['recommendation']
            action = rec.get('action', 'HOLD')
            action_color = {
                'BUY': Colors.OKGREEN,
                'SELL': Colors.FAIL,
                'HOLD': Colors.WARNING
            }.get(action, Colors.OKCYAN)
            
            print(f"{action_color}{Colors.BOLD}Action: {action}{Colors.ENDC}")
            print(f"Insight: {rec.get('insight', 'N/A')}")
            print(f"Risk Level: {rec.get('risk_level', 'unknown').upper()}")
            print(f"Expected change: {rec.get('price_change_percentage', 0):+.2f}%")
    
    # Test 8: Dashboard Summary
    print_header("Test 8: Comprehensive Dashboard Summary")
    result = test_endpoint(
        "Get dashboard summary",
        "GET",
        "/dashboard-summary",
        params={'commodity': args.commodity, 'state': args.state}
    )
    results['tests']['dashboard_summary'] = {'success': result is not None}
    if result:
        summary = result.get('summary', {})
        print_info(f"Gainers: {len(summary.get('gainers', []))}")
        print_info(f"Losers: {len(summary.get('losers', []))}")
        print_info(f"States: {len(summary.get('state_comparison', []))}")
        print_info(f"Seasonal data: {len(summary.get('seasonal', []))} months")
        print_info(f"Predictions: {len(summary.get('prediction', {}).get('predictions', [])) if summary.get('prediction') else 0} days")
    
    # Summary
    print_header("📊 Test Summary")
    
    successful_tests = sum(1 for test in results['tests'].values() if test.get('success'))
    total_tests = len(results['tests'])
    
    print(f"Tests Passed: {successful_tests}/{total_tests}")
    
    for test_name, test_result in results['tests'].items():
        status = "✓" if test_result['success'] else "✗"
        print(f"{status} {test_name}")
    
    if successful_tests == total_tests:
        print_success("All tests passed! System is working correctly.")
    else:
        print_error(f"{total_tests - successful_tests} test(s) failed. Check the details above.")
    
    # Export results if requested
    if args.export:
        export_file = f"market_api_test_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        with open(export_file, 'w') as f:
            json.dump(results, f, indent=2)
        print_info(f"Results exported to {export_file}")
    
    return 0 if successful_tests == total_tests else 1

if __name__ == '__main__':
    sys.exit(main())
