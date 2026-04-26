# RAG Service - MongoDB Retrieval for CropConnect Python ML Chatbot
# Queries relevant collections based on detected intent and returns real data

from pymongo import MongoClient
import os
import re
from datetime import datetime

# MongoDB connection (lazy initialization)
_client = None
_db = None


def get_db():
    """Get MongoDB database connection (lazy init)"""
    global _client, _db
    if _db is None:
        uri = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/cropconnect')
        _client = MongoClient(uri, serverSelectionTimeoutMS=5000)
        db_name = uri.split('/')[-1].split('?')[0] or 'cropconnect'
        _db = _client[db_name]
    return _db


# ─── Intent Detection ────────────────────────────────────────────────────────

INTENT_KEYWORDS = {
    'service_search': [
        'find', 'search', 'looking', 'need', 'hire', 'book', 'nearby', 'available',
        'खोजें', 'ढूंढ', 'चाहिए', 'मिलेंगे', 'कहां', 'बुक'
    ],
    'marketplace': [
        'buy', 'sell', 'price', 'cost', 'rate', 'marketplace', 'listing', 'crop',
        'खरीद', 'बेच', 'कीमत', 'भाव', 'दाम', 'बाज़ार', 'मंडी', 'फसल'
    ],
    'disease_detection': [
        'disease', 'infection', 'pest', 'leaf', 'blight', 'fungus', 'spots',
        'बीमारी', 'रोग', 'कीट', 'पत्ती', 'झुलसा', 'फफूंद'
    ],
    'price_prediction': [
        'predict', 'forecast', 'trend', 'future', 'when to sell',
        'भविष्यवाणी', 'अनुमान', 'कब बेचें', 'ट्रेंड'
    ],
    'weather': [
        'weather', 'rain', 'temperature', 'humidity', 'monsoon', 'frost',
        'मौसम', 'बारिश', 'तापमान', 'मानसून', 'पाला'
    ],
    'booking_management': [
        'booking', 'my booking', 'cancel', 'status', 'track',
        'बुकिंग', 'रद्द', 'स्थिति'
    ],
    'analytics': [
        'analytics', 'statistics', 'report', 'total', 'earnings',
        'विश्लेषण', 'रिपोर्ट', 'कुल', 'कमाई'
    ],
    'general_farming': [
        'farming', 'agriculture', 'soil', 'irrigation', 'organic', 'scheme',
        'खेती', 'कृषि', 'मिट्टी', 'सिंचाई', 'जैविक', 'योजना'
    ]
}

SUB_INTENT_KEYWORDS = {
    'labor': ['labor', 'worker', 'मजदूर', 'काम', 'harvesting', 'plowing', 'कटाई'],
    'transport': ['transport', 'truck', 'vehicle', 'delivery', 'गाड़ी', 'ट्रक', 'परिवहन'],
    'doctor': ['doctor', 'consultant', 'expert', 'डॉक्टर', 'विशेषज्ञ', 'crop doctor'],
    'shop': ['shop', 'store', 'fertilizer shop', 'दुकान', 'खाद की दुकान', 'seed shop']
}

CROP_NAMES = [
    'wheat', 'rice', 'cotton', 'soybean', 'sugarcane', 'maize', 'tomato',
    'potato', 'onion', 'mango', 'banana', 'chana', 'moong', 'mustard',
    'गेहूं', 'चावल', 'कपास', 'सोयाबीन', 'गन्ना', 'मक्का', 'टमाटर',
    'आलू', 'प्याज', 'आम', 'केला', 'चना', 'मूंग', 'सरसों'
]


def detect_intent(message):
    """Detect intent from user message"""
    msg_lower = message.lower()
    scores = {}

    for intent, keywords in INTENT_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw in msg_lower)
        scores[intent] = score

    best_intent = max(scores, key=scores.get) if max(scores.values()) > 0 else 'general_farming'

    # Sub-intent detection
    sub_intent = None
    if best_intent == 'service_search':
        for sub, keywords in SUB_INTENT_KEYWORDS.items():
            if any(kw in msg_lower for kw in keywords):
                sub_intent = sub
                break

    # Entity extraction
    crops = [c for c in CROP_NAMES if c.lower() in msg_lower]

    return {
        'intent': best_intent,
        'sub_intent': sub_intent,
        'crops': crops,
        'confidence': min(max(scores.values()) / 3, 1.0) if max(scores.values()) > 0 else 0.3
    }


# ─── RAG Retrieval ────────────────────────────────────────────────────────────

MAX_RESULTS = 5


def retrieve_context(intent, sub_intent, user_role, entities, user_id=None):
    """Retrieve relevant documents from MongoDB based on intent"""
    context = {
        'intent': intent,
        'sub_intent': sub_intent,
        'user_role': user_role,
        'documents': [],
        'summary': '',
        'data_source': ''
    }

    try:
        db = get_db()

        if intent == 'service_search':
            _retrieve_service_data(db, context, sub_intent, entities)
        elif intent == 'marketplace':
            _retrieve_marketplace_data(db, context, entities)
        elif intent == 'booking_management':
            _retrieve_booking_data(db, context, user_id)
        elif intent == 'price_prediction':
            _retrieve_price_data(db, context, entities)
        elif intent == 'disease_detection':
            context['summary'] = 'Disease detection requires an image upload. Direct user to the Disease Detection feature.'
            context['data_source'] = 'system'
        elif intent == 'weather':
            context['summary'] = 'Weather data should be fetched from the weather API. Suggest user check the Weather section.'
            context['data_source'] = 'system'
        elif intent == 'analytics':
            _retrieve_analytics_data(db, context, user_role, user_id)
        else:
            _retrieve_general_data(db, context, entities)

    except Exception as e:
        print(f"RAG retrieval error: {e}")
        context['summary'] = 'Unable to retrieve data at this time.'
        context['data_source'] = 'error'

    return context


def _retrieve_service_data(db, context, sub_intent, entities):
    """Retrieve service providers from MongoDB"""
    if sub_intent == 'labor':
        query = {'isOpenToWork': True}
        laborers = list(db.laborprofiles.find(query).sort('rating', -1).limit(MAX_RESULTS))
        context['documents'] = [{
            'type': 'labor',
            'name': l.get('name', 'N/A'),
            'skills': ', '.join(l.get('skills', [])),
            'wage': f"₹{l.get('wageAmount', 0)}/{l.get('wageType', 'daily')}",
            'location': f"{l.get('location', {}).get('city', '')}, {l.get('location', {}).get('state', '')}",
            'rating': l.get('rating', 'New'),
            'experience': f"{l.get('experience', {}).get('years', 0)} years"
        } for l in laborers]
        context['summary'] = f"Found {len(laborers)} available laborers."
        context['data_source'] = 'laborprofiles'

    elif sub_intent == 'transport':
        query = {'isAvailable': True}
        transporters = list(db.transporterprofiles.find(query).sort('rating', -1).limit(MAX_RESULTS))
        context['documents'] = [{
            'type': 'transporter',
            'name': t.get('driverName', 'N/A'),
            'vehicleType': t.get('vehicleType', 'N/A'),
            'capacity': f"{t.get('loadCapacity', {}).get('value', 0)} {t.get('loadCapacity', {}).get('unit', 'ton')}",
            'pricePerKm': f"₹{t.get('basePricePerKm', 0)}/km",
            'serviceArea': f"{t.get('serviceArea', {}).get('city', '')}, {t.get('serviceArea', {}).get('state', '')}",
            'rating': t.get('rating', 'New')
        } for t in transporters]
        context['summary'] = f"Found {len(transporters)} available transporters."
        context['data_source'] = 'transporterprofiles'

    elif sub_intent == 'doctor':
        query = {'available': True}
        doctors = list(db.doctors.find(query).sort('rating', -1).limit(MAX_RESULTS))
        context['documents'] = [{
            'type': 'doctor',
            'name': d.get('name', 'N/A'),
            'specialization': d.get('specialization', 'N/A'),
            'experience': d.get('experience', 'N/A'),
            'fee': f"₹{d.get('consultationFee', 0)}",
            'location': d.get('location', 'N/A'),
            'rating': d.get('rating', 'New')
        } for d in doctors]
        context['summary'] = f"Found {len(doctors)} available crop doctors."
        context['data_source'] = 'doctors'

    elif sub_intent == 'shop':
        query = {'status': 'active'}
        shops = list(db.shopprofiles.find(query).sort('rating', -1).limit(MAX_RESULTS))
        context['documents'] = [{
            'type': 'shop',
            'name': s.get('shopName', 'N/A'),
            'shopType': s.get('shopType', 'general'),
            'owner': s.get('ownerName', 'N/A'),
            'location': f"{s.get('location', {}).get('city', '')}, {s.get('location', {}).get('state', '')}",
            'phone': s.get('phone', 'N/A'),
            'rating': s.get('rating', 'New')
        } for s in shops]
        context['summary'] = f"Found {len(shops)} agricultural shops."
        context['data_source'] = 'shopprofiles'

    else:
        # Count all services
        counts = {
            'laborers': db.laborprofiles.count_documents({'isOpenToWork': True}),
            'transporters': db.transporterprofiles.count_documents({'isAvailable': True}),
            'doctors': db.doctors.count_documents({'available': True}),
            'shops': db.shopprofiles.count_documents({'status': 'active'})
        }
        context['summary'] = f"Available: {counts['laborers']} laborers, {counts['transporters']} transporters, {counts['doctors']} doctors, {counts['shops']} shops."
        context['data_source'] = 'multiple'


def _retrieve_marketplace_data(db, context, entities):
    """Retrieve marketplace posts"""
    query = {'status': 'active', 'isAvailable': True}
    if entities.get('crops'):
        crop = entities['crops'][0]
        query['$or'] = [
            {'title': {'$regex': crop, '$options': 'i'}},
            {'category': {'$regex': crop, '$options': 'i'}}
        ]

    posts = list(db.universalposts.find(query).sort('createdAt', -1).limit(MAX_RESULTS))
    context['documents'] = [{
        'type': 'marketplace_post',
        'title': p.get('title', 'N/A'),
        'postType': p.get('postType', 'N/A'),
        'category': p.get('category', 'N/A'),
        'price': f"₹{p.get('price', 0)} ({p.get('priceType', 'fixed')})",
        'quantity': f"{p.get('quantity', 'N/A')} {p.get('unit', '')}",
        'location': f"{p.get('location', {}).get('city', '')}, {p.get('location', {}).get('state', '')}"
    } for p in posts]
    context['summary'] = f"Found {len(posts)} marketplace listings."
    context['data_source'] = 'universalposts'


def _retrieve_booking_data(db, context, user_id):
    """Retrieve user bookings"""
    if not user_id:
        context['summary'] = 'User authentication required to view bookings.'
        context['data_source'] = 'system'
        return

    from bson import ObjectId
    bookings = list(db.bookings.find({'user': ObjectId(user_id)}).sort('createdAt', -1).limit(MAX_RESULTS))
    context['documents'] = [{
        'type': 'booking',
        'bookingType': b.get('bookingType', 'N/A'),
        'status': b.get('status', 'N/A'),
        'scheduledDate': str(b.get('scheduledDate', 'N/A')),
        'estimatedPrice': f"₹{b.get('estimatedPrice', 0)}" if b.get('estimatedPrice') else 'N/A'
    } for b in bookings]
    context['summary'] = f"Found {len(bookings)} bookings."
    context['data_source'] = 'bookings'


def _retrieve_price_data(db, context, entities):
    """Retrieve price data from marketplace"""
    if entities.get('crops'):
        crop = entities['crops'][0]
        posts = list(db.universalposts.find({
            'status': 'active',
            'postType': 'sell',
            '$or': [
                {'title': {'$regex': crop, '$options': 'i'}},
                {'category': {'$regex': crop, '$options': 'i'}}
            ]
        }).sort('createdAt', -1).limit(10))

        if posts:
            prices = [p['price'] for p in posts if p.get('price', 0) > 0]
            avg = round(sum(prices) / len(prices)) if prices else 0
            context['documents'] = [{
                'crop': crop,
                'averagePrice': f'₹{avg}',
                'priceRange': f'₹{min(prices)} - ₹{max(prices)}' if prices else 'N/A',
                'listingsCount': len(posts)
            }]
            context['summary'] = f"Found {len(posts)} listings for {crop}. Average price: ₹{avg}."
        else:
            context['summary'] = f"No active listings found for {crop}."
    else:
        context['summary'] = 'No specific crop mentioned for price info.'
    context['data_source'] = 'universalposts/prices'


def _retrieve_analytics_data(db, context, user_role, user_id):
    """Retrieve analytics data"""
    stats = {
        'platformUsers': db.users.count_documents({}),
        'activePosts': db.universalposts.count_documents({'status': 'active'})
    }
    context['documents'] = [stats]
    context['summary'] = f"Platform stats: {stats['platformUsers']} users, {stats['activePosts']} active posts."
    context['data_source'] = 'analytics'


def _retrieve_general_data(db, context, entities):
    """Retrieve general context"""
    posts = list(db.universalposts.find({'status': 'active'}).sort('createdAt', -1).limit(3))
    if posts:
        context['documents'] = [{
            'type': 'recent_post',
            'title': p.get('title', 'N/A'),
            'category': p.get('category', 'N/A'),
            'price': f"₹{p.get('price', 0)}" if p.get('price') else 'N/A'
        } for p in posts]
        context['summary'] = f"{len(posts)} recent posts found."
    else:
        context['summary'] = 'No specific data found.'
    context['data_source'] = 'general'
