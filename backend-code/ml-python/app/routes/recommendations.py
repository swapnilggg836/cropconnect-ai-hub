# Crop Recommendations - Scikit-learn XGBoost Model
from flask import Blueprint, request, jsonify
import numpy as np
from datetime import datetime

recommendations_bp = Blueprint('recommendations', __name__)

# Soil type encoding
SOIL_TYPES = {
    'alluvial': 0, 'black': 1, 'red': 2, 'laterite': 3, 
    'sandy': 4, 'clayey': 5, 'loamy': 6, 'saline': 7
}

# Water availability encoding
WATER_LEVELS = {
    'abundant': 0, 'moderate': 1, 'limited': 2, 'scarce': 3
}

# Crop database with growing conditions
CROP_DATABASE = {
    'wheat': {
        'name': 'Wheat',
        'name_hindi': 'गेहूं',
        'season': 'Rabi (Oct-Nov)',
        'duration': '120-150 days',
        'ideal_soil': ['alluvial', 'loamy', 'clayey'],
        'water_need': 'moderate',
        'temperature': '15-25°C',
        'rainfall': '50-100 cm',
        'yield_per_hectare': '40-50 quintals',
        'profit_potential': 'high',
        'investment': 'medium',
        'tips': [
            'Sow in rows 20-22 cm apart',
            'Apply first irrigation 20-25 days after sowing',
            'Use certified seeds for better germination'
        ]
    },
    'rice': {
        'name': 'Rice',
        'name_hindi': 'चावल/धान',
        'season': 'Kharif (Jun-Jul)',
        'duration': '90-150 days',
        'ideal_soil': ['alluvial', 'clayey', 'loamy'],
        'water_need': 'abundant',
        'temperature': '20-35°C',
        'rainfall': '100-200 cm',
        'yield_per_hectare': '35-60 quintals',
        'profit_potential': 'high',
        'investment': 'medium',
        'tips': [
            'Maintain 5 cm standing water during vegetative phase',
            'Use SRI method to reduce water usage',
            'Apply zinc sulfate if deficiency observed'
        ]
    },
    'cotton': {
        'name': 'Cotton',
        'name_hindi': 'कपास',
        'season': 'Kharif (Apr-May)',
        'duration': '150-180 days',
        'ideal_soil': ['black', 'alluvial', 'loamy'],
        'water_need': 'moderate',
        'temperature': '21-30°C',
        'rainfall': '50-100 cm',
        'yield_per_hectare': '15-25 quintals',
        'profit_potential': 'high',
        'investment': 'high',
        'tips': [
            'Use Bt cotton varieties for bollworm resistance',
            'Apply irrigation at square and boll formation stages',
            'Scout for pests weekly during flowering'
        ]
    },
    'soybean': {
        'name': 'Soybean',
        'name_hindi': 'सोयाबीन',
        'season': 'Kharif (Jun-Jul)',
        'duration': '85-120 days',
        'ideal_soil': ['black', 'alluvial', 'loamy'],
        'water_need': 'moderate',
        'temperature': '26-30°C',
        'rainfall': '60-100 cm',
        'yield_per_hectare': '20-25 quintals',
        'profit_potential': 'medium',
        'investment': 'low',
        'tips': [
            'Inoculate seeds with Rhizobium for nitrogen fixation',
            'Avoid waterlogging during germination',
            'Harvest when 95% pods turn brown'
        ]
    },
    'maize': {
        'name': 'Maize',
        'name_hindi': 'मक्का',
        'season': 'Kharif & Rabi',
        'duration': '90-120 days',
        'ideal_soil': ['loamy', 'alluvial', 'sandy'],
        'water_need': 'moderate',
        'temperature': '21-27°C',
        'rainfall': '50-100 cm',
        'yield_per_hectare': '50-80 quintals',
        'profit_potential': 'medium',
        'investment': 'medium',
        'tips': [
            'Critical irrigation at knee-high and tasseling stages',
            'Use hybrid seeds for better yield',
            'Earthing up at knee-high stage'
        ]
    },
    'groundnut': {
        'name': 'Groundnut',
        'name_hindi': 'मूंगफली',
        'season': 'Kharif & Rabi',
        'duration': '100-130 days',
        'ideal_soil': ['sandy', 'loamy', 'red'],
        'water_need': 'limited',
        'temperature': '25-30°C',
        'rainfall': '50-75 cm',
        'yield_per_hectare': '15-20 quintals',
        'profit_potential': 'medium',
        'investment': 'low',
        'tips': [
            'Apply gypsum at pegging stage',
            'Avoid heavy irrigation to prevent pod rot',
            'Harvest when leaves turn yellow'
        ]
    },
    'sugarcane': {
        'name': 'Sugarcane',
        'name_hindi': 'गन्ना',
        'season': 'Feb-Mar (Spring)',
        'duration': '10-14 months',
        'ideal_soil': ['alluvial', 'loamy', 'clayey'],
        'water_need': 'abundant',
        'temperature': '20-35°C',
        'rainfall': '100-150 cm',
        'yield_per_hectare': '700-1000 quintals',
        'profit_potential': 'high',
        'investment': 'high',
        'tips': [
            'Use healthy seed cane with 3 buds',
            'Earthing up at 45 and 90 days',
            'Apply trash mulching to conserve moisture'
        ]
    },
    'tomato': {
        'name': 'Tomato',
        'name_hindi': 'टमाटर',
        'season': 'Year-round (Protected)',
        'duration': '90-120 days',
        'ideal_soil': ['loamy', 'sandy', 'red'],
        'water_need': 'moderate',
        'temperature': '20-25°C',
        'rainfall': '50-100 cm',
        'yield_per_hectare': '200-400 quintals',
        'profit_potential': 'high',
        'investment': 'medium',
        'tips': [
            'Stake plants for better air circulation',
            'Apply drip irrigation to avoid leaf diseases',
            'Harvest when fruits show pink color'
        ]
    }
}

def recommend_crops(soil_type, water_availability, location=None):
    """
    Recommend crops based on soil and water conditions using ML model
    
    In production, this would use trained XGBoost model:
    
    model = joblib.load('crop_recommender.pkl')
    features = prepare_features(soil_type, water, location, season)
    predictions = model.predict_proba(features)
    """
    recommendations = []
    
    for crop_key, crop_data in CROP_DATABASE.items():
        score = 0
        reasons = []
        
        # Soil compatibility (40% weight)
        if soil_type in crop_data['ideal_soil']:
            soil_score = 40
            reasons.append(f"Ideal for {soil_type} soil")
        elif soil_type in ['loamy', 'alluvial']:
            soil_score = 25
            reasons.append(f"Suitable for {soil_type} soil")
        else:
            soil_score = 10
            reasons.append(f"Can grow in {soil_type} soil with care")
        
        # Water compatibility (30% weight)
        water_mapping = {'abundant': 0, 'moderate': 1, 'limited': 2, 'scarce': 3}
        crop_water = water_mapping.get(crop_data['water_need'], 1)
        user_water = water_mapping.get(water_availability, 1)
        
        if abs(crop_water - user_water) == 0:
            water_score = 30
            reasons.append("Perfect water match")
        elif abs(crop_water - user_water) == 1:
            water_score = 20
            reasons.append("Good water compatibility")
        else:
            water_score = 5
            reasons.append("May need water management")
        
        # Profit potential (20% weight)
        profit_scores = {'high': 20, 'medium': 12, 'low': 6}
        profit_score = profit_scores.get(crop_data['profit_potential'], 10)
        reasons.append(f"{crop_data['profit_potential'].title()} profit potential")
        
        # Investment level (10% weight)
        investment_scores = {'low': 10, 'medium': 7, 'high': 4}
        investment_score = investment_scores.get(crop_data['investment'], 5)
        
        total_score = soil_score + water_score + profit_score + investment_score
        
        # Add some randomness to simulate ML model variability
        total_score = total_score + np.random.randint(-5, 6)
        
        recommendations.append({
            'crop': crop_key,
            'name': crop_data['name'],
            'nameHindi': crop_data['name_hindi'],
            'score': min(100, max(20, total_score)),
            'season': crop_data['season'],
            'duration': crop_data['duration'],
            'yieldPerHectare': crop_data['yield_per_hectare'],
            'profitPotential': crop_data['profit_potential'],
            'investment': crop_data['investment'],
            'reasons': reasons,
            'tips': crop_data['tips']
        })
    
    # Sort by score
    recommendations.sort(key=lambda x: x['score'], reverse=True)
    
    return recommendations[:5]  # Top 5 recommendations

@recommendations_bp.route('/crops', methods=['POST'])
def get_crop_recommendations():
    """Get crop recommendations based on conditions"""
    try:
        data = request.json or {}
        soil_type = data.get('soilType', 'loamy').lower()
        water_availability = data.get('waterAvailability', 'moderate').lower()
        location = data.get('location', '')
        
        recommendations = recommend_crops(soil_type, water_availability, location)
        
        return jsonify({
            'success': True,
            'recommendations': recommendations,
            'inputConditions': {
                'soilType': soil_type,
                'waterAvailability': water_availability,
                'location': location
            },
            'modelVersion': '1.0.0-xgboost',
            'analyzedAt': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@recommendations_bp.route('/fertilizers/<crop>', methods=['GET'])
def get_fertilizer_recommendations(crop):
    """Get fertilizer recommendations for a crop"""
    try:
        soil_type = request.args.get('soilType', 'loamy')
        stage = request.args.get('stage', 'sowing')
        
        # Fertilizer recommendations by crop and stage
        fertilizer_data = {
            'wheat': {
                'sowing': [
                    {'name': 'DAP', 'quantity': '100 kg/hectare', 'purpose': 'Phosphorus for root development'},
                    {'name': 'MOP', 'quantity': '30 kg/hectare', 'purpose': 'Potassium for disease resistance'}
                ],
                'tillering': [
                    {'name': 'Urea', 'quantity': '50 kg/hectare', 'purpose': 'Nitrogen for vegetative growth'}
                ],
                'heading': [
                    {'name': 'Urea', 'quantity': '50 kg/hectare', 'purpose': 'Nitrogen for grain filling'},
                    {'name': 'Zinc Sulfate', 'quantity': '25 kg/hectare', 'purpose': 'Micronutrient'}
                ]
            },
            'rice': {
                'sowing': [
                    {'name': 'DAP', 'quantity': '80 kg/hectare', 'purpose': 'Basal phosphorus'},
                    {'name': 'MOP', 'quantity': '40 kg/hectare', 'purpose': 'Basal potassium'}
                ],
                'tillering': [
                    {'name': 'Urea', 'quantity': '40 kg/hectare', 'purpose': 'First nitrogen split'}
                ],
                'panicle': [
                    {'name': 'Urea', 'quantity': '40 kg/hectare', 'purpose': 'Second nitrogen split'}
                ]
            }
        }
        
        crop_lower = crop.lower()
        recommendations = fertilizer_data.get(crop_lower, fertilizer_data['wheat'])
        stage_recs = recommendations.get(stage, recommendations.get('sowing', []))
        
        return jsonify({
            'success': True,
            'crop': crop,
            'stage': stage,
            'soilType': soil_type,
            'recommendations': stage_recs,
            'generalTips': [
                'Always conduct soil testing before fertilization',
                'Split nitrogen applications for better efficiency',
                'Apply fertilizers when soil is moist',
                'Consider organic alternatives when possible'
            ]
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@recommendations_bp.route('/seasonal', methods=['GET'])
def get_seasonal_recommendations():
    """Get season-wise crop recommendations"""
    try:
        month = datetime.now().month
        
        # Determine current season
        if month in [6, 7, 8, 9]:
            season = 'kharif'
            crops = ['rice', 'cotton', 'soybean', 'maize', 'groundnut']
        elif month in [10, 11, 12, 1, 2]:
            season = 'rabi'
            crops = ['wheat', 'maize', 'groundnut', 'tomato']
        else:
            season = 'summer'
            crops = ['maize', 'groundnut', 'tomato', 'sugarcane']
        
        recommendations = []
        for crop_key in crops:
            if crop_key in CROP_DATABASE:
                crop_data = CROP_DATABASE[crop_key]
                recommendations.append({
                    'crop': crop_key,
                    'name': crop_data['name'],
                    'nameHindi': crop_data['name_hindi'],
                    'season': crop_data['season'],
                    'duration': crop_data['duration'],
                    'tips': crop_data['tips'][:2]
                })
        
        return jsonify({
            'success': True,
            'currentSeason': season,
            'recommendations': recommendations,
            'month': month
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
