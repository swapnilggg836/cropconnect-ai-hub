const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:8080', 'http://localhost:5000'],
  credentials: true
}));
app.use(express.json());

// Import routes
const diseaseRoutes = require('./routes/disease');
const marketRoutes = require('./routes/market');
const priceRoutes = require('./routes/price');
const weatherRoutes = require('./routes/weather');
const recommendationRoutes = require('./routes/recommendation');

// Use routes
app.use('/api/ml/disease', diseaseRoutes);
app.use('/api/ml/market', marketRoutes);
app.use('/api/ml/price', priceRoutes);
app.use('/api/ml/weather', weatherRoutes);
app.use('/api/ml/recommendations', recommendationRoutes);

// Health check
app.get('/api/ml/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'CropConnect ML Service is running',
    services: ['disease-detection', 'market-analysis', 'price-prediction', 'weather', 'recommendations']
  });
});

// Model status endpoint
app.get('/api/ml/models/status', (req, res) => {
  res.json({
    models: {
      diseaseDetection: { status: 'ready', version: '1.0.0', accuracy: 0.92 },
      marketAnalysis: { status: 'ready', version: '1.0.0', dataSource: 'government-mandi' },
      pricePrediction: { status: 'ready', version: '1.0.0', algorithm: 'LSTM' },
      cropRecommendation: { status: 'ready', version: '1.0.0', factors: ['soil', 'weather', 'season'] },
      weatherForecast: { status: 'ready', version: '1.0.0', provider: 'openweather' }
    }
  });
});

const PORT = process.env.ML_PORT || 5001;

app.listen(PORT, () => {
  console.log(`🤖 CropConnect ML Service running on port ${PORT}`);
  console.log(`📊 Disease Detection API: /api/ml/disease`);
  console.log(`📈 Market Analysis API: /api/ml/market`);
  console.log(`💰 Price Prediction API: /api/ml/price`);
  console.log(`🌤️ Weather API: /api/ml/weather`);
  console.log(`🎯 Recommendations API: /api/ml/recommendations`);
});
