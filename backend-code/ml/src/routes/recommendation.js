const express = require('express');
const router = express.Router();

// Crop recommendation based on soil, season, and location
const cropDatabase = {
  'clay': ['Rice', 'Wheat', 'Sugarcane', 'Cotton'],
  'sandy': ['Groundnut', 'Watermelon', 'Carrot', 'Potato'],
  'loamy': ['Tomato', 'Beans', 'Maize', 'Vegetables'],
  'black': ['Cotton', 'Soybean', 'Jowar', 'Sunflower'],
  'red': ['Groundnut', 'Millets', 'Pulses', 'Castor']
};

const seasonCrops = {
  'kharif': ['Rice', 'Cotton', 'Soybean', 'Maize', 'Jowar', 'Bajra', 'Groundnut', 'Sugarcane'],
  'rabi': ['Wheat', 'Barley', 'Gram', 'Mustard', 'Peas', 'Lentil', 'Potato', 'Onion'],
  'zaid': ['Watermelon', 'Muskmelon', 'Cucumber', 'Vegetables', 'Fodder']
};

// Get current season
const getCurrentSeason = () => {
  const month = new Date().getMonth();
  if (month >= 5 && month <= 9) return 'kharif';
  if (month >= 10 || month <= 2) return 'rabi';
  return 'zaid';
};

// Recommend crops based on conditions
router.post('/crops', async (req, res) => {
  try {
    const { soilType, location, waterAvailability, budget, landSize } = req.body;

    // Simulate ML processing
    await new Promise(resolve => setTimeout(resolve, 1000));

    const currentSeason = getCurrentSeason();
    const soilCrops = cropDatabase[soilType?.toLowerCase()] || cropDatabase.loamy;
    const seasonalCrops = seasonCrops[currentSeason];
    
    // Find intersection of suitable crops
    const recommendedCrops = soilCrops.filter(c => 
      seasonalCrops.some(sc => sc.toLowerCase() === c.toLowerCase())
    );

    // Add additional crops based on market demand
    const additionalCrops = ['Tomato', 'Onion', 'Potato'].filter(c => 
      !recommendedCrops.includes(c) && (waterAvailability === 'high' || waterAvailability === 'medium')
    );

    const allRecommendations = [...recommendedCrops, ...additionalCrops.slice(0, 2)];

    const cropDetails = allRecommendations.map(crop => ({
      crop,
      suitability: recommendedCrops.includes(crop) ? 'Highly Suitable' : 'Moderately Suitable',
      expectedYield: `${Math.round(Math.random() * 30 + 20)} quintal/hectare`,
      estimatedCost: `₹${Math.round(Math.random() * 20000 + 15000)}/hectare`,
      expectedProfit: `₹${Math.round(Math.random() * 50000 + 30000)}/hectare`,
      waterRequirement: waterAvailability === 'low' ? 'Low' : 'Medium',
      growingDays: Math.round(Math.random() * 60 + 90),
      marketDemand: ['High', 'Medium', 'High'][Math.floor(Math.random() * 3)]
    }));

    res.json({
      success: true,
      input: { soilType, location, waterAvailability, budget, landSize },
      currentSeason,
      recommendations: cropDetails,
      topRecommendation: cropDetails[0],
      tips: [
        `Best time to sow for ${currentSeason} season is starting now`,
        'Consider crop rotation to maintain soil health',
        'Check government MSP rates before finalizing crop'
      ]
    });
  } catch (error) {
    console.error('Crop recommendation error:', error);
    res.status(500).json({ success: false, message: 'Error generating recommendations' });
  }
});

// Recommend fertilizers for a crop
router.get('/fertilizers/:crop', (req, res) => {
  const { crop } = req.params;
  const { soilType = 'loamy', stage = 'growth' } = req.query;

  const fertilizerPlan = {
    basal: [
      { name: 'DAP', quantity: '50 kg/hectare', timing: 'Before sowing' },
      { name: 'Potash', quantity: '25 kg/hectare', timing: 'Before sowing' }
    ],
    growth: [
      { name: 'Urea', quantity: '50 kg/hectare', timing: '25-30 days after sowing' },
      { name: 'NPK 10:26:26', quantity: '25 kg/hectare', timing: '40-45 days after sowing' }
    ],
    flowering: [
      { name: 'Urea', quantity: '25 kg/hectare', timing: 'At flowering' },
      { name: 'Micronutrients', quantity: 'As per soil test', timing: 'Foliar spray' }
    ]
  };

  const organicAlternatives = [
    { name: 'Vermicompost', quantity: '2 tonnes/hectare', benefit: 'Improves soil structure' },
    { name: 'Neem Cake', quantity: '200 kg/hectare', benefit: 'Natural pest repellent' },
    { name: 'Jeevamrut', quantity: '200 L/hectare', benefit: 'Boosts soil microbes' }
  ];

  res.json({
    success: true,
    crop,
    soilType,
    currentStage: stage,
    fertilizerSchedule: fertilizerPlan,
    currentRecommendation: fertilizerPlan[stage] || fertilizerPlan.growth,
    organicAlternatives,
    tips: [
      'Apply fertilizers in the evening or early morning',
      'Ensure adequate moisture before fertilizer application',
      'Consider soil testing every 2-3 years'
    ]
  });
});

// Get nearby posts/products recommendation
router.post('/nearby', async (req, res) => {
  try {
    const { userId, location, interests, radius = 50 } = req.body;

    // Simulate distance-based recommendation
    await new Promise(resolve => setTimeout(resolve, 500));

    // Mock nearby recommendations
    const recommendations = [
      {
        type: 'product',
        title: 'Fresh Tomatoes - 50 kg available',
        seller: 'राजेश पाटील',
        distance: Math.round(Math.random() * radius),
        price: 2500,
        rating: 4.5,
        matchScore: 0.92
      },
      {
        type: 'product',
        title: 'Organic Fertilizer - Best Quality',
        seller: 'किसान खाद भंडार',
        distance: Math.round(Math.random() * radius),
        price: 800,
        rating: 4.8,
        matchScore: 0.88
      },
      {
        type: 'service',
        title: 'Tractor for Rent - Daily Basis',
        provider: 'श्री गणेश ट्रांसपोर्ट',
        distance: Math.round(Math.random() * radius),
        price: 1500,
        rating: 4.3,
        matchScore: 0.85
      },
      {
        type: 'labor',
        title: 'Experienced Harvester Available',
        name: 'रामू काका',
        distance: Math.round(Math.random() * radius),
        dailyRate: 500,
        rating: 4.7,
        matchScore: 0.82
      }
    ];

    // Sort by match score and distance
    recommendations.sort((a, b) => {
      const scoreA = a.matchScore - (a.distance / 100);
      const scoreB = b.matchScore - (b.distance / 100);
      return scoreB - scoreA;
    });

    res.json({
      success: true,
      location,
      radius,
      recommendations,
      totalFound: recommendations.length,
      filters: {
        applied: interests || [],
        available: ['vegetables', 'grains', 'equipment', 'fertilizer', 'labor', 'transport']
      }
    });
  } catch (error) {
    console.error('Nearby recommendation error:', error);
    res.status(500).json({ success: false, message: 'Error finding nearby items' });
  }
});

// Get personalized feed recommendations
router.get('/feed/:userId', (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  // Simulate personalized recommendations based on user history
  const feedItems = [];
  const types = ['post', 'product', 'tip', 'news'];

  for (let i = 0; i < parseInt(limit); i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    feedItems.push({
      id: `item_${Date.now()}_${i}`,
      type,
      relevanceScore: (0.7 + Math.random() * 0.3).toFixed(2),
      content: type === 'tip' 
        ? 'Farming tip based on your interests'
        : type === 'news'
        ? 'Market update relevant to your crops'
        : 'Content from farmers you might know',
      engagementProbability: (0.5 + Math.random() * 0.5).toFixed(2)
    });
  }

  res.json({
    success: true,
    userId,
    page: parseInt(page),
    feed: feedItems,
    hasMore: page < 10
  });
});

module.exports = router;
