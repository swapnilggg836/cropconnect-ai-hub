# CropConnect AI - ML Service Setup

## Overview
The ML service provides AI-powered features for CropConnect AI including:
- Disease Detection (image-based crop disease identification)
- Market Analysis (live mandi prices, trends)
- Price Prediction (LSTM-based forecasting)
- Weather Analysis (agricultural advisories)
- Smart Recommendations (crops, fertilizers, nearby items)

## Prerequisites
- Node.js (v18+)
- Python 3.9+ (optional, for actual ML models)

## Setup Instructions

### 1. Navigate to ML folder
```bash
cd backend-code/ml
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Create .env file
```bash
cp .env.example .env
```

### 4. Run the ML Service
```bash
npm run dev
```

The ML service will start on http://localhost:5001

## API Endpoints

### Disease Detection
- `POST /api/ml/disease/detect` - Upload image to detect disease
- `GET /api/ml/disease/database` - Get all known diseases
- `GET /api/ml/disease/info/:diseaseKey` - Get specific disease info
- `GET /api/ml/disease/treatment/:diseaseKey` - Get treatment recommendations

### Market Analysis
- `GET /api/ml/market/prices` - Get live market prices
- `GET /api/ml/market/prices/:crop` - Get price for specific crop
- `GET /api/ml/market/trends` - Get market trend analysis
- `GET /api/ml/market/mandi/:mandiName` - Get mandi-specific prices
- `GET /api/ml/market/best-price/:crop` - Get best selling locations

### Price Prediction
- `POST /api/ml/price/predict` - Predict future prices
- `GET /api/ml/price/best-time/:crop` - Get best time to sell
- `GET /api/ml/price/history/:crop` - Get historical prices
- `POST /api/ml/price/alerts` - Set price alerts

### Weather
- `GET /api/ml/weather/current` - Get current weather
- `GET /api/ml/weather/forecast` - Get weather forecast
- `GET /api/ml/weather/advisory` - Get agricultural advisory
- `GET /api/ml/weather/rain-prediction` - Get rain prediction

### Recommendations
- `POST /api/ml/recommendations/crops` - Get crop recommendations
- `GET /api/ml/recommendations/fertilizers/:crop` - Get fertilizer plan
- `POST /api/ml/recommendations/nearby` - Get nearby items
- `GET /api/ml/recommendations/feed/:userId` - Get personalized feed

## Adding Real ML Models

### Disease Detection
Replace the mock in `routes/disease.js` with:
1. TensorFlow.js model loading
2. Image preprocessing
3. Model inference

Example:
```javascript
const tf = require('@tensorflow/tfjs-node');
const model = await tf.loadLayersModel('file://./models/disease_detection/model.json');
```

### Price Prediction
Replace mock in `routes/price.js` with:
1. LSTM model for time series
2. Historical data loading
3. Feature engineering

### Weather Integration
Replace mock in `routes/weather.js` with:
1. OpenWeather API integration
2. IMD (India Meteorological Department) data
3. Custom agricultural rules engine

## Production Deployment

1. Set environment variables for API keys
2. Connect to real data sources (AgMarknet, IMD)
3. Deploy ML models (TensorFlow, PyTorch)
4. Set up model versioning and A/B testing
5. Add monitoring and logging
