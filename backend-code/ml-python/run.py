#!/usr/bin/env python3
"""
CropConnect AI - Python ML Service
Run with: python run.py
"""

import os
from dotenv import load_dotenv

load_dotenv()

from app import create_app

app = create_app()

if __name__ == '__main__':
    port = int(os.getenv('ML_PYTHON_PORT', 5002))
    debug = os.getenv('DEBUG', 'True').lower() == 'true'
    
    print(f"""
╔═══════════════════════════════════════════════════════════╗
║       🌾 CropConnect AI - Python ML Service 🌾              ║
╠═══════════════════════════════════════════════════════════╣
║  Port: {port}                                              ║
║  Debug: {debug}                                            ║
╠═══════════════════════════════════════════════════════════╣
║  Endpoints:                                                ║
║  • Disease Detection: /api/ml/disease/detect              ║
║  • Price Prediction:  /api/ml/price/predict               ║
║  • AI Chatbot:        /api/ml/chat/message                ║
║  • Recommendations:   /api/ml/recommendations/crops       ║
║  • Nearby Matching:   /api/ml/nearby/posts                ║
╚═══════════════════════════════════════════════════════════╝
    """)
    
    app.run(host='0.0.0.0', port=port, debug=debug)
