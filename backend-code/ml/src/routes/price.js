const express = require('express');
const router = express.Router();

// Historical price data simulation
const historicalData = {
  wheat: [2100, 2150, 2180, 2200, 2220, 2250, 2280],
  rice: [2700, 2750, 2800, 2850, 2900, 2880, 2900],
  cotton: [6200, 6400, 6500, 6600, 6700, 6800, 6900],
  soybean: [4600, 4500, 4400, 4350, 4300, 4400, 4450],
  tomato: [1200, 1800, 2200, 1800, 1500, 1600, 1400],
  onion: [1500, 1600, 1800, 1900, 2000, 2100, 2200],
  potato: [800, 850, 900, 920, 900, 890, 910]
};

// Predict future prices using simple moving average + trend
const predictPrice = (crop, days = 7) => {
  const history = historicalData[crop] || historicalData.wheat;
  const avgChange = (history[history.length - 1] - history[0]) / history.length;
  
  const predictions = [];
  let lastPrice = history[history.length - 1];
  
  for (let i = 1; i <= days; i++) {
    const randomFactor = 1 + (Math.random() * 0.04 - 0.02); // ±2% random variation
    const predictedPrice = Math.round((lastPrice + avgChange) * randomFactor);
    predictions.push({
      day: i,
      date: new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      price: predictedPrice,
      confidence: Math.max(0.6, 0.95 - (i * 0.05)) // Confidence decreases with time
    });
    lastPrice = predictedPrice;
  }

  return predictions;
};

// Predict prices for a crop
router.post('/predict', async (req, res) => {
  try {
    const { crop, location, days = 7 } = req.body;

    if (!crop) {
      return res.status(400).json({ success: false, message: 'Crop name is required' });
    }

    // Simulate ML processing
    await new Promise(resolve => setTimeout(resolve, 1500));

    const history = historicalData[crop.toLowerCase()] || historicalData.wheat;
    const currentPrice = history[history.length - 1];
    const predictions = predictPrice(crop.toLowerCase(), days);
    const trend = predictions[predictions.length - 1].price > currentPrice ? 'up' : 'down';

    res.json({
      success: true,
      crop: crop.toLowerCase(),
      location: location || 'All India',
      currentPrice,
      predictions,
      trend,
      recommendation: trend === 'up' 
        ? 'Hold your produce - prices expected to rise'
        : 'Consider selling soon - prices may decline',
      confidence: 0.85,
      modelVersion: '1.0.0',
      analyzedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Price prediction error:', error);
    res.status(500).json({ success: false, message: 'Error predicting prices' });
  }
});

// Get best time to sell
router.get('/best-time/:crop', (req, res) => {
  const { crop } = req.params;
  const { months = 6 } = req.query;

  // Simulate seasonal analysis
  const seasonalData = [];
  const currentMonth = new Date().getMonth();
  const basePrice = (historicalData[crop.toLowerCase()] || historicalData.wheat).slice(-1)[0];

  // Seasonal factors (simplified)
  const seasonalFactors = {
    wheat: [1.0, 1.02, 1.05, 0.95, 0.92, 0.90, 0.88, 0.92, 0.98, 1.02, 1.05, 1.03],
    rice: [0.95, 0.93, 0.90, 0.92, 0.95, 0.98, 1.02, 1.05, 1.08, 1.05, 1.02, 0.98],
    cotton: [0.90, 0.92, 0.95, 0.98, 1.02, 1.05, 1.08, 1.05, 1.02, 0.98, 0.95, 0.92],
    tomato: [1.2, 1.1, 1.0, 0.8, 0.7, 0.9, 1.1, 1.3, 1.4, 1.2, 1.0, 1.1],
    onion: [0.8, 0.9, 1.0, 1.1, 1.2, 1.0, 0.9, 0.8, 1.0, 1.2, 1.3, 1.1]
  };

  const factors = seasonalFactors[crop.toLowerCase()] || seasonalFactors.wheat;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < parseInt(months); i++) {
    const monthIndex = (currentMonth + i) % 12;
    seasonalData.push({
      month: monthNames[monthIndex],
      expectedPrice: Math.round(basePrice * factors[monthIndex]),
      recommendation: factors[monthIndex] > 1.05 ? 'good' : factors[monthIndex] < 0.95 ? 'avoid' : 'neutral'
    });
  }

  const bestMonth = seasonalData.reduce((best, current) => 
    current.expectedPrice > best.expectedPrice ? current : best
  );

  res.json({
    success: true,
    crop,
    currentPrice: basePrice,
    seasonalAnalysis: seasonalData,
    bestTimeToSell: {
      month: bestMonth.month,
      expectedPrice: bestMonth.expectedPrice,
      priceIncrease: `${((bestMonth.expectedPrice - basePrice) / basePrice * 100).toFixed(1)}%`
    },
    tip: `Wait until ${bestMonth.month} for maximum returns if storage is possible`
  });
});

// Get price alerts setup
router.post('/alerts', (req, res) => {
  const { crop, targetPrice, alertType, userId } = req.body;

  // In production, this would save to database and trigger notifications
  res.json({
    success: true,
    alert: {
      id: `alert_${Date.now()}`,
      crop,
      targetPrice,
      alertType, // 'above' or 'below'
      userId,
      status: 'active',
      createdAt: new Date().toISOString()
    },
    message: `Alert set for ${crop} when price goes ${alertType} ₹${targetPrice}`
  });
});

// Get historical prices
router.get('/history/:crop', (req, res) => {
  const { crop } = req.params;
  const { days = 30 } = req.query;

  const history = historicalData[crop.toLowerCase()] || historicalData.wheat;
  const extendedHistory = [];
  
  for (let i = parseInt(days) - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const baseIdx = Math.min(history.length - 1, Math.floor((parseInt(days) - 1 - i) / 4));
    const variation = 1 + (Math.random() * 0.04 - 0.02);
    
    extendedHistory.push({
      date: date.toISOString().split('T')[0],
      price: Math.round(history[baseIdx] * variation),
      volume: Math.round(Math.random() * 10000) + 1000
    });
  }

  res.json({
    success: true,
    crop,
    days: parseInt(days),
    history: extendedHistory,
    average: Math.round(extendedHistory.reduce((sum, d) => sum + d.price, 0) / extendedHistory.length),
    highest: Math.max(...extendedHistory.map(d => d.price)),
    lowest: Math.min(...extendedHistory.map(d => d.price))
  });
});

module.exports = router;
