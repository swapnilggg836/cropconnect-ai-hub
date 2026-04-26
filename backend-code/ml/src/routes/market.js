const express = require('express');
const router = express.Router();

// Simulated market data (In production, this would come from government APIs or web scraping)
const marketData = {
  crops: {
    'wheat': { 
      nameHindi: 'गेहूं',
      minPrice: 2100, 
      maxPrice: 2400, 
      modalPrice: 2250,
      unit: 'quintal',
      trend: 'up',
      changePercent: 2.5,
      volume: 15000,
      majorMandis: ['Indore', 'Ujjain', 'Bhopal', 'Delhi']
    },
    'rice': { 
      nameHindi: 'चावल',
      minPrice: 2600, 
      maxPrice: 3200, 
      modalPrice: 2900,
      unit: 'quintal',
      trend: 'stable',
      changePercent: 0.5,
      volume: 12000,
      majorMandis: ['Lucknow', 'Patna', 'Kolkata', 'Chennai']
    },
    'cotton': { 
      nameHindi: 'कपास',
      minPrice: 6000, 
      maxPrice: 7500, 
      modalPrice: 6800,
      unit: 'quintal',
      trend: 'up',
      changePercent: 4.2,
      volume: 8000,
      majorMandis: ['Nagpur', 'Aurangabad', 'Rajkot', 'Guntur']
    },
    'soybean': { 
      nameHindi: 'सोयाबीन',
      minPrice: 4000, 
      maxPrice: 4800, 
      modalPrice: 4400,
      unit: 'quintal',
      trend: 'down',
      changePercent: -1.8,
      volume: 10000,
      majorMandis: ['Indore', 'Latur', 'Akola', 'Khandwa']
    },
    'sugarcane': { 
      nameHindi: 'गन्ना',
      minPrice: 285, 
      maxPrice: 350, 
      modalPrice: 315,
      unit: 'quintal',
      trend: 'stable',
      changePercent: 0,
      volume: 50000,
      majorMandis: ['Meerut', 'Kolhapur', 'Belgaum', 'Lucknow']
    },
    'tomato': { 
      nameHindi: 'टमाटर',
      minPrice: 800, 
      maxPrice: 2500, 
      modalPrice: 1500,
      unit: 'quintal',
      trend: 'down',
      changePercent: -15.5,
      volume: 5000,
      majorMandis: ['Nashik', 'Pune', 'Bangalore', 'Madanapalle']
    },
    'onion': { 
      nameHindi: 'प्याज',
      minPrice: 1200, 
      maxPrice: 2800, 
      modalPrice: 2000,
      unit: 'quintal',
      trend: 'up',
      changePercent: 8.5,
      volume: 8000,
      majorMandis: ['Lasalgaon', 'Nashik', 'Bangalore', 'Indore']
    },
    'potato': { 
      nameHindi: 'आलू',
      minPrice: 600, 
      maxPrice: 1200, 
      modalPrice: 900,
      unit: 'quintal',
      trend: 'stable',
      changePercent: 1.2,
      volume: 15000,
      majorMandis: ['Agra', 'Faridabad', 'Indore', 'Kolkata']
    }
  },
  states: ['Maharashtra', 'Madhya Pradesh', 'Gujarat', 'Karnataka', 'Punjab', 'Uttar Pradesh', 'Rajasthan']
};

// Get live market prices for all crops
router.get('/prices', (req, res) => {
  const { state, crop } = req.query;
  
  let crops = Object.entries(marketData.crops).map(([key, data]) => ({
    crop: key,
    ...data,
    lastUpdated: new Date().toISOString()
  }));

  if (crop) {
    crops = crops.filter(c => c.crop === crop.toLowerCase());
  }

  res.json({
    success: true,
    state: state || 'All India',
    prices: crops,
    lastUpdated: new Date().toISOString()
  });
});

// Get price for specific crop
router.get('/prices/:crop', (req, res) => {
  const { crop } = req.params;
  const { state } = req.query;

  const cropData = marketData.crops[crop.toLowerCase()];
  
  if (!cropData) {
    return res.status(404).json({ success: false, message: 'Crop not found' });
  }

  // Simulate state-wise variation
  const stateVariation = state ? (Math.random() * 200 - 100) : 0;

  res.json({
    success: true,
    crop,
    state: state || 'All India',
    minPrice: Math.round(cropData.minPrice + stateVariation),
    maxPrice: Math.round(cropData.maxPrice + stateVariation),
    modalPrice: Math.round(cropData.modalPrice + stateVariation),
    unit: cropData.unit,
    trend: cropData.trend,
    changePercent: cropData.changePercent,
    volume: cropData.volume,
    majorMandis: cropData.majorMandis,
    lastUpdated: new Date().toISOString()
  });
});

// Get market trends analysis
router.get('/trends', (req, res) => {
  const { period = '7d' } = req.query;
  
  // Simulate trend data
  const trendData = Object.entries(marketData.crops).map(([crop, data]) => ({
    crop,
    nameHindi: data.nameHindi,
    currentPrice: data.modalPrice,
    weekAgoPrice: Math.round(data.modalPrice * (1 - data.changePercent/100)),
    change: data.changePercent,
    trend: data.trend,
    prediction: data.trend === 'up' ? 'bullish' : data.trend === 'down' ? 'bearish' : 'neutral',
    volume: data.volume,
    volatility: data.crop === 'tomato' || data.crop === 'onion' ? 'high' : 'low'
  }));

  res.json({
    success: true,
    period,
    trends: trendData,
    marketSentiment: 'moderately bullish',
    topGainers: trendData.filter(t => t.trend === 'up').slice(0, 3),
    topLosers: trendData.filter(t => t.trend === 'down').slice(0, 3),
    analyzedAt: new Date().toISOString()
  });
});

// Get mandi-wise prices
router.get('/mandi/:mandiName', (req, res) => {
  const { mandiName } = req.params;
  
  const mandiPrices = Object.entries(marketData.crops)
    .filter(([_, data]) => data.majorMandis.some(m => m.toLowerCase() === mandiName.toLowerCase()))
    .map(([crop, data]) => ({
      crop,
      nameHindi: data.nameHindi,
      minPrice: data.minPrice + Math.round(Math.random() * 100 - 50),
      maxPrice: data.maxPrice + Math.round(Math.random() * 100 - 50),
      modalPrice: data.modalPrice + Math.round(Math.random() * 100 - 50),
      unit: data.unit,
      arrivals: Math.round(Math.random() * 1000) + 100
    }));

  if (mandiPrices.length === 0) {
    return res.status(404).json({ success: false, message: 'Mandi not found' });
  }

  res.json({
    success: true,
    mandi: mandiName,
    date: new Date().toISOString().split('T')[0],
    prices: mandiPrices
  });
});

// Get best selling locations for a crop
router.get('/best-price/:crop', (req, res) => {
  const { crop } = req.params;
  const cropData = marketData.crops[crop.toLowerCase()];
  
  if (!cropData) {
    return res.status(404).json({ success: false, message: 'Crop not found' });
  }

  const recommendations = cropData.majorMandis.map(mandi => ({
    mandi,
    price: cropData.modalPrice + Math.round(Math.random() * 300 - 100),
    distance: Math.round(Math.random() * 200) + 10,
    rating: (4 + Math.random()).toFixed(1),
    buyerCount: Math.round(Math.random() * 50) + 10
  })).sort((a, b) => b.price - a.price);

  res.json({
    success: true,
    crop,
    recommendations,
    bestMandi: recommendations[0],
    tip: 'Consider transportation costs when choosing the selling location'
  });
});

module.exports = router;
