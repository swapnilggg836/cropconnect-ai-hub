# Price Prediction - PyTorch LSTM Model
from flask import Blueprint, request, jsonify
import numpy as np
from datetime import datetime, timedelta
import json

price_bp = Blueprint('price', __name__)

# Historical price data for major crops (₹ per quintal)
CROP_PRICE_DATA = {
    'wheat': {
        'name': 'Wheat',
        'name_hindi': 'गेहूं',
        'history': [2100, 2120, 2150, 2180, 2200, 2220, 2250, 2280, 2300, 2280, 2290, 2310, 2340, 2360],
        'msp': 2275,
        'season': 'rabi',
        'volatility': 0.03
    },
    'rice': {
        'name': 'Rice',
        'name_hindi': 'चावल',
        'history': [2700, 2750, 2800, 2850, 2900, 2880, 2900, 2920, 2950, 2980, 3000, 2980, 2960, 2990],
        'msp': 2183,
        'season': 'kharif',
        'volatility': 0.04
    },
    'cotton': {
        'name': 'Cotton',
        'name_hindi': 'कपास',
        'history': [6200, 6400, 6500, 6600, 6700, 6800, 6900, 7000, 7100, 6950, 6900, 6850, 6920, 7050],
        'msp': 6620,
        'season': 'kharif',
        'volatility': 0.05
    },
    'soybean': {
        'name': 'Soybean',
        'name_hindi': 'सोयाबीन',
        'history': [4600, 4500, 4400, 4350, 4300, 4400, 4450, 4500, 4550, 4480, 4420, 4380, 4450, 4520],
        'msp': 4600,
        'season': 'kharif',
        'volatility': 0.04
    },
    'sugarcane': {
        'name': 'Sugarcane',
        'name_hindi': 'गन्ना',
        'history': [310, 312, 315, 318, 320, 322, 325, 328, 330, 332, 335, 337, 340, 342],
        'msp': 315,
        'season': 'annual',
        'volatility': 0.02
    },
    'tomato': {
        'name': 'Tomato',
        'name_hindi': 'टमाटर',
        'history': [1200, 1400, 1800, 2200, 1800, 1500, 1600, 1400, 1200, 1500, 1800, 2000, 1600, 1400],
        'msp': None,
        'season': 'all',
        'volatility': 0.15
    },
    'onion': {
        'name': 'Onion',
        'name_hindi': 'प्याज',
        'history': [1500, 1600, 1800, 1900, 2000, 2100, 2200, 2400, 2200, 2000, 1900, 1800, 2000, 2200],
        'msp': None,
        'season': 'rabi',
        'volatility': 0.12
    },
    'potato': {
        'name': 'Potato',
        'name_hindi': 'आलू',
        'history': [800, 850, 900, 920, 900, 890, 910, 950, 980, 1000, 1020, 980, 950, 970],
        'msp': None,
        'season': 'rabi',
        'volatility': 0.08
    }
}

# Simulated PyTorch LSTM prediction
def predict_lstm(history, days=7, volatility=0.04):
    """
    In production, this would use a trained PyTorch LSTM model:
    
    model = PriceLSTM()
    model.load_state_dict(torch.load('price_lstm.pth'))
    model.eval()
    
    sequence = torch.tensor(history[-30:]).float().unsqueeze(0)
    with torch.no_grad():
        predictions = model(sequence)
    """
    last_price = history[-1]
    
    # Calculate trend from recent history
    if len(history) >= 7:
        recent_change = (history[-1] - history[-7]) / history[-7]
        trend = recent_change / 7  # Daily trend
    else:
        trend = 0.001  # Slight upward default
    
    predictions = []
    current_price = last_price
    
    for i in range(days):
        # Add trend + random walk
        noise = np.random.normal(0, volatility) * current_price
        next_price = current_price * (1 + trend) + noise
        
        # Confidence decreases with prediction horizon
        confidence = max(0.55, 0.95 - (i * 0.05))
        
        predictions.append({
            'day': i + 1,
            'date': (datetime.now() + timedelta(days=i+1)).strftime('%Y-%m-%d'),
            'price': round(next_price),
            'minPrice': round(next_price * (1 - volatility)),
            'maxPrice': round(next_price * (1 + volatility)),
            'confidence': round(confidence, 2)
        })
        
        current_price = next_price
    
    return predictions

from app.services.price_predictor import predict_price as real_predict_price

@price_bp.route('/predict', methods=['POST'])
def predict_price():
    """Predict future prices for a crop using real ML model"""
    try:
        data = request.json or {}
        crop = data.get('crop', 'wheat').lower()
        location = data.get('location', 'All India')
        days = min(int(data.get('days', 7)), 30)
        features = data.get('features', {})
        # Merge crop/location into features for model input
        features['crop'] = crop
        features['location'] = location

        # Predict price using real model
        predicted_price = real_predict_price(crop, features)

        response = {
            'success': True,
            'crop': crop,
            'location': location,
            'predictedPrice': predicted_price,
            'confidence': 0.85,
            'modelVersion': '1.0.0-real-ml',
            'analyzedAt': datetime.now().isoformat()
        }
        return jsonify(response)
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@price_bp.route('/history/<crop>', methods=['GET'])
def get_price_history(crop):
    """Get historical prices for a crop"""
    try:
        days = int(request.args.get('days', 30))
        crop_data = CROP_PRICE_DATA.get(crop.lower())
        
        if not crop_data:
            return jsonify({'success': False, 'message': 'Crop not found'}), 404
        
        history = crop_data['history']
        
        # Generate extended history
        extended = []
        for i in range(min(days, len(history))):
            date = datetime.now() - timedelta(days=days-i)
            idx = min(i, len(history)-1)
            variation = np.random.uniform(-0.02, 0.02)
            price = int(history[idx] * (1 + variation))
            
            extended.append({
                'date': date.strftime('%Y-%m-%d'),
                'price': price,
                'volume': np.random.randint(1000, 10000)
            })
        
        return jsonify({
            'success': True,
            'crop': crop,
            'cropName': crop_data['name'],
            'days': days,
            'history': extended,
            'average': int(np.mean([h['price'] for h in extended])),
            'highest': max(h['price'] for h in extended),
            'lowest': min(h['price'] for h in extended),
            'msp': crop_data['msp']
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@price_bp.route('/best-time/<crop>', methods=['GET'])
def get_best_time(crop):
    """Get best time to sell a crop based on seasonal analysis"""
    try:
        months = int(request.args.get('months', 6))
        crop_data = CROP_PRICE_DATA.get(crop.lower())
        
        if not crop_data:
            crop_data = CROP_PRICE_DATA['wheat']
        
        current_price = crop_data['history'][-1]
        current_month = datetime.now().month
        
        # Seasonal factors
        seasonal_factors = {
            'wheat': [1.02, 1.05, 1.08, 0.95, 0.92, 0.90, 0.88, 0.92, 0.98, 1.02, 1.05, 1.03],
            'rice': [0.95, 0.93, 0.90, 0.92, 0.95, 0.98, 1.02, 1.05, 1.08, 1.05, 1.02, 0.98],
            'cotton': [0.90, 0.92, 0.95, 0.98, 1.02, 1.05, 1.08, 1.05, 1.02, 0.98, 0.95, 0.92],
            'soybean': [0.92, 0.95, 0.98, 1.00, 1.02, 1.05, 1.08, 1.06, 1.04, 1.00, 0.96, 0.94],
            'tomato': [1.2, 1.1, 1.0, 0.8, 0.7, 0.9, 1.1, 1.3, 1.4, 1.2, 1.0, 1.1],
            'onion': [0.8, 0.9, 1.0, 1.1, 1.2, 1.0, 0.9, 0.8, 1.0, 1.2, 1.3, 1.1]
        }
        
        factors = seasonal_factors.get(crop.lower(), seasonal_factors['wheat'])
        month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        
        analysis = []
        for i in range(months):
            month_idx = (current_month - 1 + i) % 12
            expected_price = int(current_price * factors[month_idx])
            
            if factors[month_idx] > 1.05:
                recommendation = 'excellent'
            elif factors[month_idx] > 0.98:
                recommendation = 'good'
            elif factors[month_idx] > 0.92:
                recommendation = 'neutral'
            else:
                recommendation = 'avoid'
            
            analysis.append({
                'month': month_names[month_idx],
                'monthIndex': month_idx + 1,
                'expectedPrice': expected_price,
                'factor': round(factors[month_idx], 2),
                'recommendation': recommendation
            })
        
        best_month = max(analysis, key=lambda x: x['expectedPrice'])
        
        return jsonify({
            'success': True,
            'crop': crop,
            'currentPrice': current_price,
            'seasonalAnalysis': analysis,
            'bestTimeToSell': {
                'month': best_month['month'],
                'expectedPrice': best_month['expectedPrice'],
                'priceIncrease': f"{((best_month['expectedPrice'] - current_price) / current_price * 100):.1f}%"
            },
            'tip': f"Wait until {best_month['month']} for maximum returns if storage is possible",
            'tipHindi': f"यदि भंडारण संभव है तो अधिकतम लाभ के लिए {best_month['month']} तक प्रतीक्षा करें"
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@price_bp.route('/market', methods=['GET'])
def get_market_prices():
    """Get current market prices for all crops"""
    try:
        prices = []
        for key, data in CROP_PRICE_DATA.items():
            history = data['history']
            current = history[-1]
            previous = history[-2] if len(history) > 1 else current
            change = current - previous
            
            prices.append({
                'crop': key,
                'name': data['name'],
                'nameHindi': data['name_hindi'],
                'price': current,
                'unit': 'quintal',
                'change': change,
                'changePercent': round((change / previous) * 100, 2) if previous else 0,
                'trend': 'up' if change > 0 else ('down' if change < 0 else 'stable'),
                'msp': data['msp'],
                'season': data['season']
            })
        
        return jsonify({
            'success': True,
            'prices': prices,
            'updatedAt': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
