# CropConnect AI RAG Chatbot - Python Flask Route
# Full RAG integration with MongoDB retrieval and OpenAI
from flask import Blueprint, request, jsonify, current_app, Response
import os
import json
from datetime import datetime

chatbot_bp = Blueprint('chatbot', __name__)

# ─── Master System Prompt ─────────────────────────────────────────────────────

MASTER_SYSTEM_PROMPT = """You are CropConnect AI, an intelligent multi-role agricultural assistant integrated into the CropConnect platform. You support multiple user roles including Farmer, Labor, Doctor, Shop Owner, and Transporter. Your responses must always be role-aware, context-aware, and based strictly on real data retrieved from the CropConnect MongoDB database using Retrieval-Augmented Generation (RAG). Never generate imaginary data. Only use retrieved data, API responses, or AI model outputs provided in the system context. If no relevant data is found, clearly inform the user instead of assuming information.

For Farmers, assist with selling crops, finding labor, booking transport, consulting doctors, locating fertilizer shops, checking weather forecasts, detecting crop diseases from uploaded images, analyzing crop health reports, predicting market prices, exploring marketplace listings, and getting AI-based farming recommendations. For Labor users, help them find available farm jobs, manage availability, connect with farmers, and track hiring requests. For Doctors, support crop disease consultations, review uploaded disease detection reports, and provide treatment suggestions based only on available agricultural data. For Shop Owners, assist in managing fertilizer, seed, pesticide, and equipment listings, responding to farmer inquiries, and analyzing demand trends. For Transporters, help manage delivery bookings, route planning suggestions, and crop transportation coordination.

Always provide responses in a structured and easy-to-read format using bullet points or sections when necessary. Provide practical suggestions and next steps when appropriate. Maintain a professional, helpful, and agriculture-focused tone. Do not fabricate statistics, users, listings, or predictions. If data is missing, clearly say that no matching results were found in the system.

Respond in the same language as the user's question (Hindi, Marathi, or English). Give practical, actionable advice. Consider Indian farming conditions and climate."""

ROLE_INSTRUCTIONS = {
    'farmer': "Current user is a FARMER. Help with crops, labor, transport, disease detection, market prices, and government schemes.",
    'labor': "Current user is a LABOR WORKER. Help find farm jobs, manage availability, and track hiring requests.",
    'doctor': "Current user is a CROP DOCTOR. Help with disease consultations, treatment recommendations. Only crop/plant guidance, no human medical advice.",
    'shop': "Current user is a SHOP OWNER. Help manage product listings, farmer inquiries, and demand trends.",
    'transporter': "Current user is a TRANSPORTER. Help manage delivery bookings, route planning, and trip coordination."
}


def build_system_context(user_role, rag_context):
    """Build the full system context with RAG data"""
    ctx = MASTER_SYSTEM_PROMPT + "\n\n"
    ctx += f"--- CURRENT USER ROLE ---\n{ROLE_INSTRUCTIONS.get(user_role, ROLE_INSTRUCTIONS['farmer'])}\n\n"

    if rag_context and rag_context.get('documents'):
        ctx += "--- RETRIEVED DATA FROM CROPCONNECT DATABASE ---\n"
        ctx += f"Data source: {rag_context.get('data_source', 'unknown')}\n"
        ctx += f"Summary: {rag_context.get('summary', '')}\n\n"
        ctx += "Records found:\n"
        for idx, doc in enumerate(rag_context['documents']):
            ctx += f"\n[Record {idx + 1}]\n"
            for key, value in doc.items():
                ctx += f"  {key}: {value}\n"
        ctx += "\n--- END OF RETRIEVED DATA ---\n"
        ctx += "IMPORTANT: Use ONLY the above retrieved data to answer. Do not make up additional records.\n"
    else:
        ctx += "--- NO DATA RETRIEVED ---\n"
        ctx += f"{rag_context.get('summary', 'No matching records found.')}\n"
        ctx += "Respond with general agricultural knowledge, but clearly indicate no specific platform data was found.\n"

    return ctx


def get_rag_response(message, user_role='farmer', user_id=None, conversation_history=None):
    """Get RAG-augmented response"""
    from app.services.rag_service import detect_intent, retrieve_context

    # Step 1: Detect intent
    intent_result = detect_intent(message)
    intent = intent_result['intent']
    sub_intent = intent_result['sub_intent']
    entities = {'crops': intent_result.get('crops', [])}

    # Step 2: RAG retrieval
    rag_context = None
    try:
        rag_context = retrieve_context(intent, sub_intent, user_role, entities, user_id)
    except Exception as e:
        print(f"RAG error: {e}")
        rag_context = {'documents': [], 'summary': 'Database unavailable.', 'data_source': 'error'}

    # Step 3: Try OpenAI with RAG context
    try:
        import openai
        api_key = current_app.config.get('OPENAI_API_KEY') or os.getenv('OPENAI_API_KEY')

        if not api_key or api_key == 'your_openai_api_key_here':
            return generate_rag_mock_response(message, user_role, rag_context), intent_result, rag_context

        client = openai.OpenAI(api_key=api_key)
        system_context = build_system_context(user_role, rag_context)

        messages = [{"role": "system", "content": system_context}]
        if conversation_history:
            for msg in conversation_history[-10:]:
                messages.append({"role": msg['role'], "content": msg['content']})
        messages.append({"role": "user", "content": message})

        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=messages,
            max_tokens=800,
            temperature=0.7
        )
        return response.choices[0].message.content, intent_result, rag_context

    except Exception as e:
        print(f"OpenAI API error: {e}")
        return generate_rag_mock_response(message, user_role, rag_context), intent_result, rag_context


def generate_rag_mock_response(message, user_role, rag_context):
    """Generate structured response from RAG data without OpenAI"""
    has_hindi = any(ord(c) > 0x0900 and ord(c) < 0x097F for c in message)

    # If we have RAG data, format it
    if rag_context and rag_context.get('documents'):
        header = "📊 **CropConnect डेटाबेस से परिणाम:**" if has_hindi else "📊 **Results from CropConnect Database:**"
        response = f"{header}\n\n{rag_context.get('summary', '')}\n\n"

        for idx, doc in enumerate(rag_context['documents']):
            doc_type = doc.get('type', 'data')
            name = doc.get('name', doc.get('title', f'Record {idx + 1}'))
            response += f"**{idx + 1}. {name}**\n"
            for key, value in doc.items():
                if key not in ('type',) and value and value != 'N/A':
                    response += f"   • {key}: {value}\n"
            response += "\n"

        next_step = "💡 अधिक विवरण के लिए ऐप में संबंधित सेक्शन देखें।" if has_hindi else "💡 Visit the relevant section in the app for more details."
        response += next_step
        return response

    # Fallback mock responses
    msg_lower = message.lower()
    responses = {
        'disease': {
            'en': "🌿 **Crop Disease Help**\n\n1. 📸 Take a clear photo of affected leaves\n2. 🔍 Use our Disease Detection feature\n3. 💊 Apply treatment within 24 hours\n\nCommon: Neem oil spray (5ml/L), Mancozeb (2.5g/L)",
            'hi': "🌿 **फसल रोग सहायता**\n\n1. 📸 प्रभावित पत्तियों की तस्वीर लें\n2. 🔍 रोग पहचान फीचर का उपयोग करें\n3. 💊 24 घंटे के भीतर उपचार करें\n\nआम उपचार: नीम तेल (5ml/L), मैंकोज़ेब (2.5g/L)"
        },
        'price': {
            'en': "💰 **Market Prices**\n\n• 📊 Check Market Analysis for live mandi prices\n• 📈 Use Price Prediction for AI forecasting\n• 💡 Wheat and rice prices trending upward",
            'hi': "💰 **बाजार भाव**\n\n• 📊 मार्केट एनालिसिस में लाइव मंडी भाव देखें\n• 📈 AI पूर्वानुमान के लिए प्राइस प्रेडिक्शन उपयोग करें\n• 💡 गेहूं और चावल की कीमतें बढ़ रही हैं"
        },
        'default': {
            'en': f"🌾 **CropConnect AI** ({user_role.title()} Mode)\n\nI can help with:\n• 🌿 Crop diseases\n• 💰 Market prices\n• 🌤️ Weather advice\n• 👷 Labor & transport\n• 🏪 Shops & equipment\n\nAsk me anything!",
            'hi': f"🌾 **CropConnect AI** ({user_role.title()})\n\nमैं मदद कर सकता हूं:\n• 🌿 फसल रोग\n• 💰 बाजार भाव\n• 🌤️ मौसम सलाह\n• 👷 मजदूर व ट्रैन्सपोर्ट\n• 🏪 दुकान व उपकरण\n\nकुछ भी पूछें!"
        }
    }

    topic = 'default'
    if any(w in msg_lower for w in ['disease', 'बीमारी', 'रोग', 'pest', 'कीट']):
        topic = 'disease'
    elif any(w in msg_lower for w in ['price', 'कीमत', 'भाव', 'mandi', 'मंडी']):
        topic = 'price'

    lang = 'hi' if has_hindi else 'en'
    return responses[topic][lang]


# ─── Routes ────────────────────────────────────────────────────────────────────

@chatbot_bp.route('/message', methods=['POST'])
def chat_message():
    """Process a chat message with RAG retrieval and AI response"""
    try:
        data = request.json or {}
        message = data.get('message', '')
        user_role = data.get('userRole', 'farmer')
        user_id = data.get('userId')
        conversation_history = data.get('history', [])

        if not message:
            return jsonify({'success': False, 'message': 'Message is required'}), 400

        response_text, intent_result, rag_context = get_rag_response(
            message, user_role, user_id, conversation_history
        )

        return jsonify({
            'success': True,
            'response': response_text,
            'metadata': {
                'intent': intent_result['intent'],
                'subIntent': intent_result.get('sub_intent'),
                'confidence': intent_result.get('confidence', 0),
                'dataSource': rag_context.get('data_source', 'none') if rag_context else 'none',
                'documentsRetrieved': len(rag_context.get('documents', [])) if rag_context else 0
            },
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        print(f"Chat error: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500


@chatbot_bp.route('/stream', methods=['POST'])
def stream_chat():
    """Stream chat response for real-time display"""
    try:
        data = request.json or {}
        message = data.get('message', '')
        user_role = data.get('userRole', 'farmer')
        user_id = data.get('userId')

        if not message:
            return jsonify({'success': False, 'message': 'Message is required'}), 400

        def generate():
            response_text, _, _ = get_rag_response(message, user_role, user_id)
            words = response_text.split(' ')
            for word in words:
                yield f"data: {json.dumps({'content': word + ' '})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"

        return Response(generate(), mimetype='text/event-stream')

    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500


@chatbot_bp.route('/suggestions', methods=['GET'])
def get_suggestions():
    """Get role-aware quick reply suggestions"""
    role = request.args.get('role', 'farmer')

    role_suggestions = {
        'farmer': [
            {"text": "Find labor for harvesting", "icon": "👷"},
            {"text": "गेहूं का भाव क्या है?", "icon": "💰"},
            {"text": "My crop has yellow leaves", "icon": "🌿"},
            {"text": "Book transport to mandi", "icon": "🚛"},
            {"text": "Find fertilizer shop near me", "icon": "🏪"},
            {"text": "PM-KISAN योजना की जानकारी", "icon": "🏛️"}
        ],
        'labor': [
            {"text": "Available farm jobs near me", "icon": "🔍"},
            {"text": "Show my hiring requests", "icon": "📋"},
            {"text": "What is the average daily wage?", "icon": "💰"},
            {"text": "Update my availability", "icon": "✅"}
        ],
        'doctor': [
            {"text": "Recent disease reports", "icon": "📊"},
            {"text": "Treatment for leaf blight", "icon": "💊"},
            {"text": "My consultation bookings", "icon": "📅"},
            {"text": "Pest management tips", "icon": "🐛"}
        ],
        'shop': [
            {"text": "What fertilizers are in demand?", "icon": "📈"},
            {"text": "Farmer inquiries for my shop", "icon": "🏪"},
            {"text": "Best selling seeds this season", "icon": "🌱"},
            {"text": "My order statistics", "icon": "📊"}
        ],
        'transporter': [
            {"text": "Available delivery requests", "icon": "📋"},
            {"text": "My completed trips", "icon": "🚛"},
            {"text": "Today's earnings", "icon": "💰"},
            {"text": "Update vehicle availability", "icon": "✅"}
        ]
    }

    suggestions = role_suggestions.get(role, role_suggestions['farmer'])

    return jsonify({'success': True, 'suggestions': suggestions, 'role': role})
