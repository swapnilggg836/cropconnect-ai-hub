# Market Analytics System - Integration Guide

## Overview

This document outlines the integration of a comprehensive Agricultural Market Analytics System into CropConnect AI Hub. The system provides real-time commodity price tracking, AI-powered price predictions, and market insights using Government of India's Agmarknet API.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                          │
│  - MarketAnalytics Dashboard                                │
│  - Advanced Analytics Components                            │
│  - Real-time Charts (Recharts)                              │
│  - State/Commodity Filtering                                │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/REST
┌────────────────────▼────────────────────────────────────────┐
│              Backend (Flask + MongoDB)                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ API Layer                                            │  │
│  │ - /api/ml/market/commodity/fetch                    │  │
│  │ - /api/ml/market/gainers-losers                     │  │
│  │ - /api/ml/market/commodity/{id}/history            │  │
│  │ - /api/ml/market/commodity/{id}/state-comparison   │  │
│  │ - /api/ml/market/commodity/{id}/seasonal           │  │
│  │ - /api/ml/market/predict/{commodity}               │  │
│  │ - /api/ml/market/recommendation/{commodity}        │  │
│  │ - /api/ml/market/dashboard-summary                 │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Services Layer                                       │  │
│  │ - MarketDataService                                │  │
│  │ - PricePredictionService                           │  │
│  │ - LSTMPricePredictor                               │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Data Layer (MongoDB)                               │  │
│  │ - commodities (cached API data)                    │  │
│  │ - predictions (model outputs)                      │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│         External APIs                                        │
│  - Government of India Agmarknet API                        │
│    (Resource ID: 9ef84268-d588-465a-a308-a864a43d0070)    │
│  - OpenWeather API                                          │
└─────────────────────────────────────────────────────────────┘
```

## Setup Instructions

### 1. Copy Models to CropConnect
✅ DiseaseDetection models copied to:
```
cropconnect-ai-hub/backend-code/ml-python/DiseaseDetection/
```

### 2. Update Environment Configuration

Create/Update `.env.example` in `backend-code/ml-python/`:

```dotenv
# Server
ML_PYTHON_PORT=5002
DEBUG=True

# MongoDB
MONGODB_URI=mongodb://localhost:27017/cropconnect

# OpenAI
OPENAI_API_KEY=your_openai_api_key_here

# Weather API
OPENWEATHER_API_KEY=a9d69e58e2534b348b435659250711

# Model Paths
DISEASE_MODEL_PATH=./DiseaseDetection/models/plant_disease_mobilenet.keras
PRICE_MODEL_PATH=./models/price_lstm.pth
RECOMMENDATION_MODEL_PATH=./models/crop_recommender.pkl

# Agricultural Market API (Government of India Agmarknet)
AGMARKNET_API_KEY=579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b
AGMARKNET_RESOURCE_ID=9ef84268-d588-465a-a308-a864a43d0070
AGMARKNET_BASE_URL=https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070

# Cache Configuration
CACHE_TIMEOUT=3600
PREDICTION_LOOKBACK_DAYS=180
```

### 3. Install Python Dependencies

```bash
cd backend-code/ml-python
pip install -r requirements.txt
```

New dependencies added:
- `requests==2.31.0` - HTTP requests to Agmarknet API
- `statsmodels==0.14.0` - Time series forecasting
- `python-dateutil==2.8.2` - Date/time utilities

### 4. Backend Integration

Files created/modified:

**New Files:**
- `app/services/market_service.py` - Market data & prediction services
- `app/routes/market.py` - API endpoints
- `app/models/lstm_predictor.py` - LSTM model implementation

**Modified Files:**
- `app/__init__.py` - Registered market blueprint

### 5. Frontend Integration

Files created:
- `src/pages/MarketAnalytics.tsx` - Main dashboard page
- `src/components/market/AdvancedAnalytics.tsx` - Advanced analytics component

## Components & Features

### Backend Services

#### MarketDataService
Handles real-time data fetching and caching:

```python
# Fetch commodity data
result = market_service.fetch_commodity_data(
    market='APMC_MARKET',
    commodity='Rice',
    state='Maharashtra'
)

# Get top gainers and losers
gainers_losers = market_service.calculate_top_gainers_losers(days=7)

# Get historical data
history = market_service.get_commodity_history('Rice', state='Punjab', days=180)

# State comparison
comparison = market_service.get_state_comparison('Wheat', days=30)

# Seasonal analytics
seasonal = market_service.get_seasonal_analytics('Maize', years=3)
```

#### PricePredictionService
LSTM-based price predictions:

```python
# Predict prices
predictions = prediction_service.predict_prices(
    commodity='Rice',
    state='Tamil Nadu',
    days_ahead=7  # or 30
)

# Get AI recommendations
recommendation = prediction_service.get_ai_recommendation(
    commodity='Rice',
    current_price=2500,
    predicted_price=2650,
    volatility=8.5
)
```

#### LSTMPricePredictor
Standalone LSTM model with fallback methods:

```python
predictor = LSTMPricePredictor(lookback=30, epochs=50)

# Train on historical data
predictor.train(price_array)

# Make predictions
predictions = predictor.predict(prices, days_ahead=7)

# Save/Load model
predictor.save_model('price_model.h5')
predictor.load_model('price_model.h5')
```

### API Endpoints

#### Commodity Data
```
GET /api/ml/market/commodity/fetch?commodity=Rice&state=Maharashtra&limit=100
```

#### Gainers & Losers
```
GET /api/ml/market/gainers-losers?days=7
```

#### Historical Data
```
GET /api/ml/market/commodity/{commodity}/history?days=180&state=Punjab
```

#### State Comparison
```
GET /api/ml/market/commodity/{commodity}/state-comparison?days=30
```

#### Seasonal Analytics
```
GET /api/ml/market/commodity/{commodity}/seasonal?years=3
```

#### Price Prediction
```
GET /api/ml/market/predict/{commodity}?days=7&state=Tamil Nadu
```

#### AI Recommendation
```
POST /api/ml/market/recommendation/{commodity}
Content-Type: application/json

{
  "current_price": 2500,
  "predicted_price": 2650,
  "volatility": 8.5
}
```

#### Dashboard Summary
```
GET /api/ml/market/dashboard-summary?commodity=Rice&state=Maharashtra
```

### Frontend Components

#### MarketAnalytics Page (`src/pages/MarketAnalytics.tsx`)
**Features:**
- Commodity and state selection
- Real-time data refresh
- Top gainers/losers tables
- Seasonal price patterns chart
- 7-day price forecast
- State-wise comparison table
- Responsive grid layout
- Dynamic loading states
- Error handling

**Key Sections:**
1. **Controls** - Commodity & state filters, refresh button
2. **Gainers/Losers** - Top 10 by percentage change
3. **Charts** - Seasonal patterns & price forecasts
4. **State Comparison** - Price variation across regions

#### AdvancedAnalytics Component (`src/components/market/AdvancedAnalytics.tsx`)
**Features:**
- Multiple metric cards (Avg, Min, Max prices, Volatility)
- Historical 90-day trend chart
- 30-day price forecast with confidence
- AI-based trading recommendations (BUY/HOLD/SELL)
- Risk level assessment
- Prediction confidence analysis
- Actionable insights

## Data Flow

### Real-Time Data Fetching
```
1. Frontend requests market/commodity/fetch?commodity=Rice
2. Backend checks MongoDB cache
3. If not cached or expired, fetches from Agmarknet API
4. Stores fresh data in MongoDB
5. Returns data to frontend
6. Frontend caches in state for 60 seconds
```

### Price Prediction Flow
```
1. User selects commodity & requests prediction
2. Backend fetches historical data (180 days)
3. Preprocesses prices (normalization)
4. LSTM model predicts 7/30 days ahead
5. Calculates confidence scores
6. Stores predictions in MongoDB
7. Returns to frontend with confidence metrics
```

### Recommendation Generation
```
1. Get current and predicted prices
2. Calculate price change percentage
3. Calculate volatility from historical data
4. Apply decision logic:
   - price_change > 5% AND volatility < 15% → BUY
   - price_change < -5% AND volatility < 15% → SELL
   - volatility > 15% → HOLD
5. Generate actionable insights
6. Return recommendation with risk level
```

## Key Features Implemented

### ✅ 1. Real-Time Agricultural Commodity Data
- Government of India Agmarknet API integration
- JSON format data parsing
- Automatic caching in MongoDB
- Fallback to cached data if API unavailable

### ✅ 2. Top Gainers & Losers Analysis
- Percentage change calculation
- 7-day rolling window
- Top 10 ranking
- Price history comparison

### ✅ 3. LSTM Price Prediction
- 30-day historical lookback
- Neural network-based forecasting
- Exponential smoothing fallback
- Confidence score calculation

### ✅ 4. State-wise Comparison
- Multi-state price aggregation
- Min/avg/max price analysis
- Regional variation metrics
- MongoDB grouping & sorting

### ✅ 5. Seasonal Analytics
- 3-year historical patterns
- Month-wise aggregation
- Best selling period identification
- Seasonal trend visualization

### ✅ 6. Market Volatility Metrics
- Standard deviation calculation
- Coefficient of variation
- Price range analysis
- Risk level assessment

### ✅ 7. AI-Based Recommendations
- BUY/HOLD/SELL signals
- Risk-adjusted insights
- Volatility-based decision rules
- Actionable trading suggestions

### ✅ 8. Professional Dashboard UI
- Gradient backgrounds & card layouts
- Sidebar with filters
- Multiple chart types (Line, Bar, Area, Scatter)
- Responsive grid design
- Real-time updates
- Mobile-friendly

### ✅ 9. MongoDB Integration
- Commodity data caching
- Prediction storage
- Historical tracking
- Fast query performance
- Automatic indexing

### ✅ 10. Weather Integration
- OpenWeather API key configured
- Ready for weather-based predictions
- Could enhance seasonal analysis

## Database Schema

### Commodities Collection
```javascript
{
  _id: String, // "MARKET_COMMODITY_STATE"
  market: String,
  commodity: String,
  state: String,
  modal_price: Number,
  min_price: Number,
  max_price: Number,
  date: Date,
  arrival: Number,
  _cached_at: Date
}
```

### Predictions Collection
```javascript
{
  commodity: String,
  state: String,
  days_ahead: Number,
  current_price: Number,
  predictions: Array,
  volatility: Number,
  confidence_score: Number,
  timestamp: Date
}
```

## Usage Examples

### Start System
```bash
# Terminal 1: Python ML Service
cd backend-code/ml-python
python run.py

# Terminal 2: Frontend
npm run dev
```

### Access Dashboard
```
http://localhost:5173/market-analytics
```

### Python API Usage
```python
import requests

# Fetch commodity data
response = requests.get(
    'http://localhost:5002/api/ml/market/commodity/fetch',
    params={'commodity': 'Rice', 'limit': 100}
)
print(response.json())

# Get predictions
response = requests.get(
    'http://localhost:5002/api/ml/market/predict/Rice',
    params={'days': 7}
)
print(response.json())

# Get recommendation
response = requests.post(
    'http://localhost:5002/api/ml/market/recommendation/Rice',
    json={
        'current_price': 2500,
        'predicted_price': 2650,
        'volatility': 8.5
    }
)
print(response.json())
```

## Performance Considerations

### Caching Strategy
- **API Cache**: 1 hour (configurable via `CACHE_TIMEOUT`)
- **Frontend State**: 60 seconds
- **MongoDB Indexing**: On commodity, state, date fields

### Optimizations
- Lazy loading of components
- Pagination for large datasets
- Request debouncing
- Chart virtualization

### Scalability
- MongoDB sharding ready
- Horizontal scaling of Flask app
- Redis cache layer (optional)
- CDN for static assets

## Error Handling

### API Failures
```python
# If Agmarknet API is down, system:
1. Logs error
2. Returns cached data
3. Falls back to previous week's data
4. Notifies frontend with "from_cache" flag
```

### Data Validation
```python
# All inputs validated with:
- Pydantic models
- Type checking
- Range validation
- Format verification
```

## Testing

### Backend Tests
```bash
cd backend-code/ml-python
python -m pytest tests/
```

### Frontend Tests
```bash
npm test
```

## Deployment

### Docker Setup (Optional)
```dockerfile
FROM python:3.9
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "run.py"]
```

### Production Checklist
- [ ] Set production MongoDB URL
- [ ] Use environment variables for API keys
- [ ] Enable CORS whitelist
- [ ] Setup error logging
- [ ] Configure rate limiting
- [ ] Enable HTTPS
- [ ] Setup monitoring & alerts

## Monitoring & Logging

### Key Metrics to Track
- API response times
- Cache hit rates
- Prediction accuracy
- User engagement
- Data freshness

### Log Locations
- Flask logs: `logs/app.log`
- Request logs: `logs/requests.log`
- Error logs: `logs/errors.log`

## Future Enhancements

1. **Advanced ML Models**
   - ARIMA for seasonal forecasting
   - Prophet for trend analysis
   - Ensemble methods

2. **Real-time Updates**
   - WebSocket integration
   - Live price ticker
   - Push notifications

3. **Analytics Features**
   - Correlation analysis
   - Crop recommendation engine
   - Risk management tools

4. **User Features**
   - Price alerts
   - Watchlist
   - Trading history
   - Export reports

5. **Mobile App**
   - React Native implementation
   - Offline data sync
   - Native push notifications

## Support & Documentation

- **API Documentation**: Swagger/OpenAPI (to be added)
- **Model Documentation**: Details in `lstm_predictor.py`
- **Database Schema**: See MongoDB connection details
- **Frontend Components**: JSDoc comments in React files

## Troubleshooting

### Common Issues

**Issue: MongoDB connection failed**
```
Solution: Ensure MongoDB is running
- Windows: mongod.exe
- Linux: sudo systemctl start mongod
- Verify MONGODB_URI in .env
```

**Issue: API Key failing**
```
Solution: Verify in .env
- AGMARKNET_API_KEY: Valid?
- OPENWEATHER_API_KEY: Valid?
- OPENAI_API_KEY: (if using chatbot)
```

**Issue: Predictions showing old data**
```
Solution: Clear MongoDB cache
- db.commodities.deleteMany({})
- Restart Flask server
- Dashboard will re-fetch data
```

**Issue: Charts not displaying**
```
Solution: Check frontend fetch
- Browser DevTools > Network tab
- Verify backend is running
- Check CORS configuration
```

## Credits

- **Data Source**: Government of India Agmarknet API
- **Weather Data**: OpenWeather API
- **Frontend**: React + Recharts + shadcn/ui
- **Backend**: Flask + MongoDB + TensorFlow
- **ML Models**: TensorFlow, PyTorch, Scikit-learn

## License

This integration is part of CropConnect AI Hub. See main repository LICENSE for details.
