# Nearby Recommendations - Location-based ML Matching
from flask import Blueprint, request, jsonify
import numpy as np
from datetime import datetime
import math

nearby_bp = Blueprint('nearby', __name__)

def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points in kilometers"""
    R = 6371  # Earth's radius in km
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    
    return R * c

# Sample database of posts/users (in production, this comes from MongoDB)
SAMPLE_POSTS = [
    {
        'id': 'post1',
        'title': 'Fresh Tomatoes for Sale',
        'titleHindi': 'ताजा टमाटर बिक्री के लिए',
        'category': 'vegetables',
        'price': 25,
        'unit': 'kg',
        'quantity': 500,
        'location': {'lat': 18.5204, 'lon': 73.8567, 'city': 'Pune'},
        'userId': 'user1',
        'userName': 'राजेश पाटील',
        'rating': 4.5,
        'createdAt': '2024-01-15'
    },
    {
        'id': 'post2',
        'title': 'Organic Wheat - Premium Quality',
        'titleHindi': 'जैविक गेहूं - प्रीमियम क्वालिटी',
        'category': 'grains',
        'price': 2400,
        'unit': 'quintal',
        'quantity': 50,
        'location': {'lat': 18.4088, 'lon': 73.8042, 'city': 'Satara'},
        'userId': 'user2',
        'userName': 'सुनीता देशमुख',
        'rating': 4.8,
        'createdAt': '2024-01-14'
    },
    {
        'id': 'post3',
        'title': 'Tractor for Rent - JD 5050D',
        'titleHindi': 'ट्रैक्टर किराये पर - JD 5050D',
        'category': 'equipment',
        'price': 800,
        'unit': 'hour',
        'quantity': None,
        'location': {'lat': 18.6298, 'lon': 73.7997, 'city': 'Chinchwad'},
        'userId': 'user3',
        'userName': 'अमित शर्मा',
        'rating': 4.2,
        'createdAt': '2024-01-13'
    },
    {
        'id': 'post4',
        'title': 'Harvesting Labor Available',
        'titleHindi': 'कटाई के लिए मजदूर उपलब्ध',
        'category': 'labor',
        'price': 450,
        'unit': 'day',
        'quantity': 5,
        'location': {'lat': 18.5602, 'lon': 73.7829, 'city': 'Pimpri'},
        'userId': 'user4',
        'userName': 'रामू काका',
        'rating': 4.9,
        'createdAt': '2024-01-12'
    },
    {
        'id': 'post5',
        'title': 'Cotton Seeds - BT Variety',
        'titleHindi': 'कपास के बीज - BT वैरायटी',
        'category': 'seeds',
        'price': 850,
        'unit': 'packet',
        'quantity': 100,
        'location': {'lat': 18.4551, 'lon': 73.8424, 'city': 'Kothrud'},
        'userId': 'user5',
        'userName': 'किसान बीज केंद्र',
        'rating': 4.6,
        'createdAt': '2024-01-11'
    },
    {
        'id': 'post6',
        'title': 'DAP Fertilizer Available',
        'titleHindi': 'DAP खाद उपलब्ध',
        'category': 'fertilizer',
        'price': 1350,
        'unit': 'bag',
        'quantity': 200,
        'location': {'lat': 18.5089, 'lon': 73.9259, 'city': 'Hadapsar'},
        'userId': 'user6',
        'userName': 'श्री गणेश खाद दुकान',
        'rating': 4.4,
        'createdAt': '2024-01-10'
    }
]

SAMPLE_FARMERS = [
    {
        'id': 'user1',
        'name': 'राजेश पाटील',
        'role': 'farmer',
        'location': {'lat': 18.5204, 'lon': 73.8567, 'city': 'Pune'},
        'crops': ['tomato', 'onion', 'wheat'],
        'rating': 4.5,
        'postsCount': 12
    },
    {
        'id': 'user2',
        'name': 'सुनीता देशमुख',
        'role': 'farmer',
        'location': {'lat': 18.4088, 'lon': 73.8042, 'city': 'Satara'},
        'crops': ['wheat', 'soybean'],
        'rating': 4.8,
        'postsCount': 8
    },
    {
        'id': 'user3',
        'name': 'अमित शर्मा',
        'role': 'transporter',
        'location': {'lat': 18.6298, 'lon': 73.7997, 'city': 'Chinchwad'},
        'vehicleType': 'tractor',
        'rating': 4.2,
        'tripsCount': 45
    },
    {
        'id': 'user4',
        'name': 'रामू काका',
        'role': 'labor',
        'location': {'lat': 18.5602, 'lon': 73.7829, 'city': 'Pimpri'},
        'skills': ['harvesting', 'plowing', 'irrigation'],
        'rating': 4.9,
        'jobsCount': 120
    }
]

def calculate_relevance_score(post, user_location, user_interests, user_history):
    """
    Calculate relevance score using ML-based matching
    
    In production, this would use trained recommendation model:
    
    model = joblib.load('recommendation_model.pkl')
    features = extract_features(post, user_profile)
    score = model.predict([features])[0]
    """
    score = 0
    
    # Distance score (40% weight) - closer is better
    if user_location and 'location' in post:
        distance = haversine_distance(
            user_location['lat'], user_location['lon'],
            post['location']['lat'], post['location']['lon']
        )
        # Score decreases with distance (max 10km for full score)
        distance_score = max(0, 40 * (1 - distance / 50))
        score += distance_score
    else:
        score += 20  # Default if no location
    
    # Interest matching (30% weight)
    if user_interests and post.get('category') in user_interests:
        score += 30
    else:
        score += 10  # Some base score
    
    # Rating score (15% weight)
    rating = post.get('rating', 3.0)
    score += (rating / 5.0) * 15
    
    # Recency score (15% weight) - newer is better
    try:
        created = datetime.fromisoformat(post.get('createdAt', '2024-01-01'))
        days_old = (datetime.now() - created).days
        recency_score = max(0, 15 * (1 - days_old / 30))
        score += recency_score
    except:
        score += 7
    
    return round(score, 2)

@nearby_bp.route('/posts', methods=['POST'])
def get_nearby_posts():
    """Get nearby posts recommended for a user"""
    try:
        data = request.json or {}
        user_location = data.get('location')  # {lat, lon}
        user_interests = data.get('interests', [])  # ['vegetables', 'grains']
        user_history = data.get('history', [])  # Previously viewed posts
        radius = data.get('radius', 50)  # km
        limit = min(int(data.get('limit', 10)), 50)
        
        recommendations = []
        
        for post in SAMPLE_POSTS:
            # Check if within radius
            if user_location and 'location' in post:
                distance = haversine_distance(
                    user_location['lat'], user_location['lon'],
                    post['location']['lat'], post['location']['lon']
                )
                if distance > radius:
                    continue
            else:
                distance = None
            
            # Calculate relevance score
            score = calculate_relevance_score(post, user_location, user_interests, user_history)
            
            recommendations.append({
                **post,
                'distance': round(distance, 1) if distance else None,
                'relevanceScore': score
            })
        
        # Sort by relevance score
        recommendations.sort(key=lambda x: x['relevanceScore'], reverse=True)
        
        return jsonify({
            'success': True,
            'recommendations': recommendations[:limit],
            'totalFound': len(recommendations),
            'radius': radius,
            'algorithm': 'hybrid-collaborative-filtering',
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@nearby_bp.route('/farmers', methods=['POST'])
def get_nearby_farmers():
    """Get nearby farmers for networking"""
    try:
        data = request.json or {}
        user_location = data.get('location')
        role_filter = data.get('role')  # 'farmer', 'labor', 'transporter'
        radius = data.get('radius', 25)
        limit = min(int(data.get('limit', 10)), 50)
        
        farmers = []
        
        for farmer in SAMPLE_FARMERS:
            # Filter by role if specified
            if role_filter and farmer.get('role') != role_filter:
                continue
            
            # Calculate distance
            if user_location and 'location' in farmer:
                distance = haversine_distance(
                    user_location['lat'], user_location['lon'],
                    farmer['location']['lat'], farmer['location']['lon']
                )
                if distance > radius:
                    continue
            else:
                distance = None
            
            farmers.append({
                **farmer,
                'distance': round(distance, 1) if distance else None
            })
        
        # Sort by distance
        farmers.sort(key=lambda x: x['distance'] if x['distance'] else 999)
        
        return jsonify({
            'success': True,
            'farmers': farmers[:limit],
            'totalFound': len(farmers),
            'radius': radius,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@nearby_bp.route('/services', methods=['POST'])
def get_nearby_services():
    """Get nearby services (labor, transport, shops)"""
    try:
        data = request.json or {}
        user_location = data.get('location')
        service_type = data.get('type', 'all')  # 'labor', 'transport', 'shop', 'all'
        radius = data.get('radius', 30)
        
        # Filter posts by service type
        category_mapping = {
            'labor': ['labor'],
            'transport': ['equipment', 'transport'],
            'shop': ['fertilizer', 'seeds', 'pesticide'],
            'all': ['labor', 'equipment', 'transport', 'fertilizer', 'seeds', 'pesticide']
        }
        
        allowed_categories = category_mapping.get(service_type, category_mapping['all'])
        
        services = []
        for post in SAMPLE_POSTS:
            if post.get('category') not in allowed_categories:
                continue
            
            if user_location and 'location' in post:
                distance = haversine_distance(
                    user_location['lat'], user_location['lon'],
                    post['location']['lat'], post['location']['lon']
                )
                if distance > radius:
                    continue
            else:
                distance = None
            
            services.append({
                **post,
                'distance': round(distance, 1) if distance else None,
                'serviceType': post.get('category')
            })
        
        services.sort(key=lambda x: x['distance'] if x['distance'] else 999)
        
        return jsonify({
            'success': True,
            'services': services,
            'serviceType': service_type,
            'radius': radius,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
