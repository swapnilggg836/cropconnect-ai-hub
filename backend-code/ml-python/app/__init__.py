# CropConnect AI - Python ML Service
from flask import Flask
from flask_cors import CORS
import os
from dotenv import load_dotenv

load_dotenv()

def create_app():
    app = Flask(__name__)
    
    # CORS Configuration
    CORS(app, origins=[
        'http://localhost:5173',
        'http://localhost:3000',
        'http://localhost:5000',
        'http://localhost:8080'
    ], supports_credentials=True)
    
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'cropconnect-ml-secret')
    app.config['MONGODB_URI'] = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/cropconnect')
    app.config['OPENAI_API_KEY'] = os.getenv('OPENAI_API_KEY', '')
    
    # Register Blueprints
    from app.routes.disease import disease_bp
    from app.routes.price import price_bp
    from app.routes.chatbot import chatbot_bp
    from app.routes.recommendations import recommendations_bp
    from app.routes.nearby import nearby_bp
    from app.routes.market import market_bp
    from app.routes.commodity import commodity_bp
    
    app.register_blueprint(disease_bp, url_prefix='/api/ml/disease')
    app.register_blueprint(price_bp, url_prefix='/api/ml/price')
    app.register_blueprint(commodity_bp, url_prefix='/api/ml/commodity')
    app.register_blueprint(chatbot_bp, url_prefix='/api/ml/chat')
    app.register_blueprint(recommendations_bp, url_prefix='/api/ml/recommendations')
    app.register_blueprint(nearby_bp, url_prefix='/api/ml/nearby')
    app.register_blueprint(market_bp, url_prefix='/api/ml/market')
    
    # Health Check
    @app.route('/api/ml/health')
    def health():
        return {
            'status': 'ok',
            'service': 'CropConnect Python ML Service',
            'version': '1.0.0',
            'models': {
                'disease_detection': 'TensorFlow CNN',
                'price_prediction': 'PyTorch LSTM',
                'crop_recommendation': 'Scikit-learn XGBoost',
                'chatbot': 'OpenAI GPT'
            }
        }
    
    return app
