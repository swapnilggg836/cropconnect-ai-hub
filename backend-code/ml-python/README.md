# CropConnect AI - Python ML Service

## Overview
This is the Python-based Machine Learning service for CropConnect AI platform. It provides advanced ML capabilities including:

- **Disease Detection** - TensorFlow CNN for plant disease identification
- **Price Prediction** - PyTorch LSTM for agricultural price forecasting
- **AI Chatbot** - OpenAI GPT for farming assistance
- **Crop Recommendations** - Scikit-learn XGBoost for personalized suggestions
- **Nearby Matching** - Location-based recommendation engine

## Installation

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or
venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt
```

## Configuration

Copy `.env.example` to `.env` and configure:

```env
ML_PYTHON_PORT=5002
DEBUG=True
MONGODB_URI=mongodb://localhost:27017/cropconnect
OPENAI_API_KEY=your_openai_api_key  # Optional for chatbot
```

## Running the Service

```bash
python run.py
```

The service will start on port 5002 by default.

## API Endpoints

### Disease Detection
```
POST /api/ml/disease/detect
Content-Type: multipart/form-data
Body: image file
```

### Price Prediction
```
POST /api/ml/price/predict
Content-Type: application/json
Body: { "crop": "wheat", "location": "Maharashtra", "days": 7 }
```

### AI Chatbot
```
POST /api/ml/chat/message
Content-Type: application/json
Body: { "message": "गेहूं में कौन सी बीमारी है?", "history": [] }
```

### Crop Recommendations
```
POST /api/ml/recommendations/crops
Content-Type: application/json
Body: { "soilType": "black", "waterAvailability": "moderate" }
```

### Nearby Posts
```
POST /api/ml/nearby/posts
Content-Type: application/json
Body: { "location": {"lat": 18.52, "lon": 73.85}, "radius": 50 }
```

## Model Information

| Model | Framework | Purpose |
|-------|-----------|---------|
| Disease CNN | TensorFlow 2.15 | Plant disease classification |
| Price LSTM | PyTorch 2.1 | Time-series price forecasting |
| Crop Recommender | Scikit-learn | Soil-based crop suggestions |
| Chatbot | OpenAI GPT-3.5 | Natural language assistance |

## Production Deployment

For production, use Gunicorn:

```bash
gunicorn -w 4 -b 0.0.0.0:5002 run:app
```

## Integration

This service integrates with:
- Node.js main backend (port 5000)
- Node.js ML service (port 5001)
- React frontend (port 5173)
