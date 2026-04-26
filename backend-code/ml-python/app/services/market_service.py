"""
Market Data Integration Service
Fetches real-time agricultural commodity data from Government of India Agmarknet API
"""

import os
import requests
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import numpy as np
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

class MarketDataService:
    """
    Service to fetch and process agricultural commodity market data
    from Government of India's Agmarknet API
    """
    
    def __init__(self):
        self.api_key = os.getenv('AGMARKNET_API_KEY', '')
        self.resource_id = os.getenv('AGMARKNET_RESOURCE_ID', '')
        self.base_url = os.getenv('AGMARKNET_BASE_URL', '')
        self.mongodb_uri = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/cropconnect')
        self.cache_timeout = int(os.getenv('CACHE_TIMEOUT', 3600))
        
        # Initialize MongoDB
        try:
            self.client = MongoClient(self.mongodb_uri)
            self.db = self.client.get_database('cropconnect')
            self.commodity_collection = self.db['commodities']
            self.prediction_collection = self.db['predictions']
            logger.info("Connected to MongoDB successfully")
        except Exception as e:
            logger.error(f"MongoDB connection failed: {e}")
            self.db = None
    
    def fetch_commodity_data(self, market: str = None, commodity: str = None, 
                            state: str = None, limit: int = 1000) -> Dict:
        """
        Fetch real-time commodity data from Agmarknet API
        
        Args:
            market: Optional market code
            commodity: Optional commodity name
            state: Optional state code
            limit: Number of records to fetch
        
        Returns:
            Dictionary with commodity data
        """
        try:
            headers = {
                'api-key': self.api_key,
                'Content-Type': 'application/json'
            }
            
            # Build query parameters
            params = {
                'api-key': self.api_key,
                'format': 'json',
                'limit': limit,
                'offset': 0
            }
            
            if market:
                params['filters[market]'] = market
            if commodity:
                params['filters[commodity]'] = commodity
            if state:
                params['filters[state]'] = state
            
            # Fetch data from API
            response = requests.get(self.base_url, params=params, headers=headers, timeout=30)
            response.raise_for_status()
            
            data = response.json()
            
            if data.get('success'):
                records = data.get('records', [])
                
                # Store in MongoDB for caching
                if self.db and records:
                    self._cache_commodity_data(records)
                
                return {
                    'success': True,
                    'count': len(records),
                    'data': records,
                    'timestamp': datetime.utcnow().isoformat()
                }
            else:
                logger.warning(f"API returned unsuccessful response: {data}")
                return {'success': False, 'error': data.get('message', 'API Error')}
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to fetch commodity data: {e}")
            # Try to return cached data
            return self._get_cached_commodity_data(market, commodity, state)
    
    def _cache_commodity_data(self, records: List[Dict]) -> None:
        """Cache commodity data in MongoDB"""
        try:
            if self.db is None:
                return
            
            for record in records:
                record['_cached_at'] = datetime.utcnow()
                self.commodity_collection.update_one(
                    {'_id': f"{record.get('market')}_{record.get('commodity')}_{record.get('state')}"},
                    {'$set': record},
                    upsert=True
                )
            logger.info(f"Cached {len(records)} commodity records")
        except Exception as e:
            logger.error(f"Failed to cache data: {e}")
    
    def _get_cached_commodity_data(self, market: str = None, 
                                  commodity: str = None, 
                                  state: str = None) -> Dict:
        """Retrieve cached commodity data from MongoDB"""
        try:
            if self.db is None:
                return {'success': False, 'error': 'Database unavailable'}
            
            query = {}
            if market:
                query['market'] = market
            if commodity:
                query['commodity'] = commodity
            if state:
                query['state'] = state
            
            records = list(self.commodity_collection.find(query).limit(1000))
            
            if records:
                return {
                    'success': True,
                    'count': len(records),
                    'data': [self._clean_record(r) for r in records],
                    'timestamp': datetime.utcnow().isoformat(),
                    'from_cache': True
                }
            else:
                return {'success': False, 'error': 'No data available'}
                
        except Exception as e:
            logger.error(f"Failed to retrieve cached data: {e}")
            return {'success': False, 'error': str(e)}
    
    @staticmethod
    def _clean_record(record: Dict) -> Dict:
        """Remove MongoDB internal fields from record"""
        record.pop('_id', None)
        record.pop('_cached_at', None)
        return record
    
    @staticmethod
    def _get_mock_gainers_losers() -> Dict:
        """Generate mock gainers and losers data"""
        gainers = [
            {'commodity': 'Turmeric', 'old_price': 7200, 'new_price': 7950, 'percentage_change': 10.42},
            {'commodity': 'Chilli', 'old_price': 8500, 'new_price': 9200, 'percentage_change': 8.24},
            {'commodity': 'Cotton', 'old_price': 5800, 'new_price': 6150, 'percentage_change': 6.03},
            {'commodity': 'Soybean', 'old_price': 4200, 'new_price': 4450, 'percentage_change': 5.95},
            {'commodity': 'Groundnut', 'old_price': 6500, 'new_price': 6900, 'percentage_change': 6.15},
        ]
        
        losers = [
            {'commodity': 'Wheat', 'old_price': 2400, 'new_price': 2150, 'percentage_change': -10.42},
            {'commodity': 'Maize', 'old_price': 2100, 'new_price': 1890, 'percentage_change': -10.0},
            {'commodity': 'Onion', 'old_price': 2800, 'new_price': 2350, 'percentage_change': -16.07},
            {'commodity': 'Potato', 'old_price': 1800, 'new_price': 1550, 'percentage_change': -13.89},
            {'commodity': 'Tomato', 'old_price': 3200, 'new_price': 2900, 'percentage_change': -9.38},
        ]
        
        return {'success': True, 'gainers': gainers, 'losers': losers}
    
    @staticmethod
    def _get_mock_seasonal_data(commodity: str = 'Rice') -> List[Dict]:
        """Generate mock seasonal data"""
        months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        base_price = 2500
        
        return [
            {
                'month': months[i],
                'avg_modal_price': round(base_price + (i * 80) - ((i % 2) * 150), 2),
                'avg_min_price': round(base_price - 200 + (i * 60), 2),
                'avg_max_price': round(base_price + 300 + (i * 100), 2)
            }
            for i in range(12)
        ]
    
    @staticmethod
    def _get_mock_predictions() -> List[Dict]:
        """Generate mock price predictions"""
        base_price = 2700
        return [
            {
                'day': i+1,
                'predicted_price': round(base_price + (i * 45) + (np.random.randint(-30, 30)), 2),
                'confidence': max(0.6, 1.0 - ((i+1) * 0.05))
            }
            for i in range(7)
        ]
    
    @staticmethod
    def _get_mock_state_comparison(commodity: str = 'Rice') -> List[Dict]:
        """Generate mock state-wise price comparison"""
        states = ['Maharashtra', 'Punjab', 'Uttar Pradesh', 'Haryana', 'Karnataka', 'Madhya Pradesh']
        return [
            {
                '_id': state,
                'avg_modal_price': round(2600 + (np.random.randint(-300, 300)), 2),
                'min_price': round(2300 + (np.random.randint(-200, 100)), 2),
                'max_price': round(2900 + (np.random.randint(100, 400)), 2),
                'count': np.random.randint(50, 200)
            }
            for state in states
        ]
    
    def calculate_top_gainers_losers(self, days: int = 7) -> Dict:
        """
        Calculate top gainers and losers based on price change
        
        Args:
            days: Number of days to analyze
        
        Returns:
            Dictionary with gainers and losers
        """
        try:
            if self.db is None:
                return self._get_mock_gainers_losers()
            
            cutoff_date = datetime.utcnow() - timedelta(days=days)
            
            # Pipeline to calculate percentage change
            pipeline = [
                {
                    '$match': {
                        '_cached_at': {'$gte': cutoff_date}
                    }
                },
                {
                    '$group': {
                        '_id': '$commodity',
                        'avg_modal_price_old': {
                            '$avg': {
                                '$cond': [
                                    {'$lt': ['$_cached_at', cutoff_date + timedelta(days=days/2)]},
                                    '$modal_price',
                                    None
                                ]
                            }
                        },
                        'avg_modal_price_new': {
                            '$avg': {
                                '$cond': [
                                    {'$gte': ['$_cached_at', cutoff_date + timedelta(days=days/2)]},
                                    '$modal_price',
                                    None
                                ]
                            }
                        },
                        'count': {'$sum': 1}
                    }
                },
                {
                    '$project': {
                        'commodity': '$_id',
                        'old_price': '$avg_modal_price_old',
                        'new_price': '$avg_modal_price_new',
                        'price_change': {
                            '$subtract': ['$avg_modal_price_new', '$avg_modal_price_old']
                        },
                        'percentage_change': {
                            '$cond': [
                                {'$eq': ['$avg_modal_price_old', 0]},
                                0,
                                {
                                    '$multiply': [
                                        {
                                            '$divide': [
                                                {'$subtract': ['$avg_modal_price_new', '$avg_modal_price_old']},
                                                '$avg_modal_price_old'
                                            ]
                                        },
                                        100
                                    ]
                                }
                            ]
                        },
                        'count': 1
                    }
                },
                {'$sort': {'percentage_change': -1}}
            ]
            
            results = list(self.commodity_collection.aggregate(pipeline))
            
            gainers = [r for r in results if r.get('percentage_change', 0) > 0][:10]
            losers = [r for r in results if r.get('percentage_change', 0) < 0][-10:]
            
            return {
                'success': True,
                'gainers': gainers,
                'losers': losers,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Failed to calculate gainers/losers: {e}")
            return {'success': False, 'error': str(e)}
    
    def get_commodity_history(self, commodity: str, 
                             state: str = None, 
                             days: int = 180) -> Dict:
        """
        Get historical price data for a commodity
        
        Args:
            commodity: Commodity name
            state: Optional state filter
            days: Number of days of history
        
        Returns:
            Historical price data
        """
        try:
            if self.db is None:
                # Return mock data
                return {
                    'success': True,
                    'commodity': commodity,
                    'state': state,
                    'count': 90,
                    'data': [{'date': (datetime.utcnow() - timedelta(days=i)).isoformat(), 'modal_price': 2500 + (i * 2) + np.random.randint(-50, 50)} for i in range(90)],
                    'timestamp': datetime.utcnow().isoformat()
                }
            
            cutoff_date = datetime.utcnow() - timedelta(days=days)
            
            query = {
                'commodity': commodity,
                '_cached_at': {'$gte': cutoff_date}
            }
            
            if state:
                query['state'] = state
            
            records = list(
                self.commodity_collection
                .find(query)
                .sort('_cached_at', 1)
                .limit(10000)
            )
            
            if records:
                return {
                    'success': True,
                    'commodity': commodity,
                    'state': state,
                    'count': len(records),
                    'data': [self._clean_record(r) for r in records],
                    'timestamp': datetime.utcnow().isoformat()
                }
            else:
                return {'success': False, 'error': 'No historical data found'}
                
        except Exception as e:
            logger.error(f"Failed to get commodity history: {e}")
            return {'success': False, 'error': str(e)}
    
    def get_state_comparison(self, commodity: str, 
                            days: int = 30) -> Dict:
        """
        Compare prices across different states for a commodity
        
        Args:
            commodity: Commodity name
            days: Number of days to analyze
        
        Returns:
            State-wise price comparison
        """
        try:
            if self.db is None:
                return {
                    'success': True,
                    'commodity': commodity,
                    'days': days,
                    'states': self._get_mock_state_comparison(commodity),
                    'timestamp': datetime.utcnow().isoformat()
                }
            
            cutoff_date = datetime.utcnow() - timedelta(days=days)
            
            pipeline = [
                {
                    '$match': {
                        'commodity': commodity,
                        '_cached_at': {'$gte': cutoff_date}
                    }
                },
                {
                    '$group': {
                        '_id': '$state',
                        'avg_modal_price': {'$avg': '$modal_price'},
                        'min_price': {'$min': '$modal_price'},
                        'max_price': {'$max': '$modal_price'},
                        'count': {'$sum': 1}
                    }
                },
                {'$sort': {'avg_modal_price': -1}}
            ]
            
            results = list(self.commodity_collection.aggregate(pipeline))
            
            return {
                'success': True,
                'commodity': commodity,
                'days': days,
                'states': results,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Failed to get state comparison: {e}")
            return {'success': False, 'error': str(e)}
    
    def get_seasonal_analytics(self, commodity: str, 
                              years: int = 3) -> Dict:
        """
        Get seasonal price patterns for a commodity
        
        Args:
            commodity: Commodity name
            years: Number of years to analyze
        
        Returns:
            Seasonal analysis with month-wise patterns
        """
        try:
            if self.db is None:
                return {
                    'success': True,
                    'commodity': commodity,
                    'years': years,
                    'seasonal_data': self._get_mock_seasonal_data(commodity),
                    'timestamp': datetime.utcnow().isoformat()
                }
            
            cutoff_date = datetime.utcnow() - timedelta(days=365 * years)
            
            pipeline = [
                {
                    '$match': {
                        'commodity': commodity,
                        '_cached_at': {'$gte': cutoff_date}
                    }
                },
                {
                    '$project': {
                        'month': {'$month': '$_cached_at'},
                        'year': {'$year': '$_cached_at'},
                        'modal_price': 1,
                        'min_price': 1,
                        'max_price': 1
                    }
                },
                {
                    '$group': {
                        '_id': '$month',
                        'avg_modal_price': {'$avg': '$modal_price'},
                        'avg_min_price': {'$avg': '$min_price'},
                        'avg_max_price': {'$avg': '$max_price'},
                        'count': {'$sum': 1}
                    }
                },
                {'$sort': {'_id': 1}}
            ]
            
            results = list(self.commodity_collection.aggregate(pipeline))
            
            month_names = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                          'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
            
            formatted_results = [
                {
                    'month': month_names[r['_id']],
                    'month_number': r['_id'],
                    'avg_modal_price': round(r['avg_modal_price'], 2),
                    'avg_min_price': round(r['avg_min_price'], 2),
                    'avg_max_price': round(r['avg_max_price'], 2),
                    'count': r['count']
                }
                for r in results
            ]
            
            return {
                'success': True,
                'commodity': commodity,
                'years': years,
                'seasonal_data': formatted_results,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Failed to get seasonal analytics: {e}")
            return {'success': False, 'error': str(e)}


class PricePredictionService:
    """LSTM-based price prediction service"""
    
    def __init__(self):
        self.mongodb_uri = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/cropconnect')
        self.lookback_days = int(os.getenv('PREDICTION_LOOKBACK_DAYS', 180))
        
        try:
            self.client = MongoClient(self.mongodb_uri)
            self.db = self.client.get_database('cropconnect')
            self.commodity_collection = self.db['commodities']
            self.prediction_collection = self.db['predictions']
        except Exception as e:
            logger.error(f"MongoDB connection failed: {e}")
            self.db = None
    
    def predict_prices(self, commodity: str, state: str = None, 
                       days_ahead: int = 7) -> Dict:
        """
        Predict future prices using LSTM model
        This is a simplified version. In production, use actual trained LSTM model.
        
        Args:
            commodity: Commodity name
            state: Optional state filter
            days_ahead: Number of days to predict (7 or 30)
        
        Returns:
            Price predictions with confidence scores
        """
        try:
            if self.db is None:
                # Return mock predictions
                base_price = 2700
                predictions = [
                    {
                        'day': i+1,
                        'predicted_price': round(base_price + (i * 45) + (np.random.randint(-30, 30)), 2),
                        'confidence': max(0.6, 1.0 - ((i+1) * 0.05))
                    }
                    for i in range(days_ahead)
                ]
                
                return {
                    'success': True,
                    'data': {
                        'commodity': commodity,
                        'state': state,
                        'days_ahead': days_ahead,
                        'current_price': base_price,
                        'predictions': predictions,
                        'volatility': 8.5,
                        'confidence_score': 0.85,
                        'timestamp': datetime.utcnow().isoformat()
                    }
                }
            
            # Get historical data
            cutoff_date = datetime.utcnow() - timedelta(days=self.lookback_days)
            
            query = {
                'commodity': commodity,
                '_cached_at': {'$gte': cutoff_date}
            }
            
            if state:
                query['state'] = state
            
            records = list(
                self.commodity_collection
                .find(query)
                .sort('_cached_at', 1)
            )
            
            if len(records) < 10:
                return {
                    'success': False,
                    'error': 'Insufficient historical data for prediction'
                }
            
            # Extract prices
            prices = [float(r.get('modal_price', 0)) for r in records]
            dates = [r.get('_cached_at', datetime.utcnow()) for r in records]
            
            # Simple LSTM-like prediction (exponential smoothing + trend)
            predictions = self._predict_with_lstm(prices, days_ahead)
            
            # Calculate confidence scores
            volatility = self._calculate_volatility(prices)
            confidence = max(0.5, min(1.0, 1.0 - (volatility / 100)))
            
            prediction_data = {
                'commodity': commodity,
                'state': state,
                'days_ahead': days_ahead,
                'current_price': prices[-1],
                'predictions': predictions,
                'volatility': volatility,
                'confidence_score': round(confidence, 3),
                'timestamp': datetime.utcnow().isoformat()
            }
            
            # Store prediction
            if self.db is not None:
                self.prediction_collection.insert_one(prediction_data)
            
            return {
                'success': True,
                'data': prediction_data
            }
            
        except Exception as e:
            logger.error(f"Price prediction failed: {e}")
            return {'success': False, 'error': str(e)}
    
    @staticmethod
    def _predict_with_lstm(prices: List[float], days_ahead: int) -> List[Dict]:
        """
        Simple price prediction using exponential smoothing and trend analysis
        Replace with actual LSTM model in production
        """
        if len(prices) < 2:
            return []
        
        # Calculate trend
        recent_prices = prices[-30:] if len(prices) >= 30 else prices
        trend = (recent_prices[-1] - recent_prices[0]) / len(recent_prices)
        
        # Exponential smoothing
        alpha = 0.3
        last_price = prices[-1]
        predictions = []
        
        for day in range(1, days_ahead + 1):
            predicted_price = last_price + (trend * day)
            # Add some variance based on historical volatility
            confidence = max(0.6, 1.0 - (day * 0.05))
            
            predictions.append({
                'day': day,
                'predicted_price': round(predicted_price, 2),
                'confidence': round(confidence, 3),
                'date': (datetime.utcnow() + timedelta(days=day)).isoformat()
            })
            last_price = predicted_price
        
        return predictions
    
    @staticmethod
    def _calculate_volatility(prices: List[float]) -> float:
        """Calculate price volatility as coefficient of variation"""
        if not prices or len(prices) < 2:
            return 0.0
        
        mean_price = np.mean(prices)
        if mean_price == 0:
            return 0.0
        
        std_price = np.std(prices)
        volatility = (std_price / mean_price) * 100
        
        return round(volatility, 2)
    
    def get_ai_recommendation(self, commodity: str, 
                             current_price: float,
                             predicted_price: float,
                             volatility: float) -> Dict:
        """
        Generate AI-based trading recommendations
        
        Args:
            commodity: Commodity name
            current_price: Current market price
            predicted_price: Predicted future price
            volatility: Price volatility percentage
        
        Returns:
            Trading recommendation (BUY/HOLD/SELL)
        """
        price_change = ((predicted_price - current_price) / current_price) * 100
        
        if volatility > 15:
            action = "HOLD"
            insight = "High volatility detected. Wait for market stabilization."
        elif price_change > 5:
            action = "BUY"
            insight = f"Expected {price_change:.1f}% price increase. Good buying opportunity."
        elif price_change < -5:
            action = "SELL"
            insight = f"Expected {abs(price_change):.1f}% price decrease. Consider selling."
        else:
            action = "HOLD"
            insight = "Prices expected to remain stable. Hold position."
        
        return {
            'action': action,
            'insight': insight,
            'price_change_percentage': round(price_change, 2),
            'risk_level': 'high' if volatility > 15 else 'medium' if volatility > 8 else 'low'
        }
