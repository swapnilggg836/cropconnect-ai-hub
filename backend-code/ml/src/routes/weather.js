const express = require('express');
const router = express.Router();

// Simulated weather data (In production, integrate with OpenWeather, IMD API, etc.)
const generateWeatherData = (location) => {
  const conditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Heavy Rain', 'Thunderstorm'];
  const baseTemp = 25 + Math.random() * 15;
  
  return {
    temperature: Math.round(baseTemp),
    feelsLike: Math.round(baseTemp + (Math.random() * 4 - 2)),
    humidity: Math.round(40 + Math.random() * 50),
    windSpeed: Math.round(5 + Math.random() * 20),
    windDirection: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor(Math.random() * 8)],
    condition: conditions[Math.floor(Math.random() * conditions.length)],
    rainfall: Math.random() > 0.7 ? Math.round(Math.random() * 50) : 0,
    uvIndex: Math.round(Math.random() * 11),
    visibility: Math.round(5 + Math.random() * 10),
    pressure: Math.round(1000 + Math.random() * 30),
    sunrise: '06:15',
    sunset: '18:45',
    moonPhase: ['New Moon', 'Waxing Crescent', 'First Quarter', 'Full Moon'][Math.floor(Math.random() * 4)]
  };
};

// Get current weather
router.get('/current', (req, res) => {
  const { location = 'Pune, Maharashtra', lat, lon } = req.query;

  const weather = generateWeatherData(location);

  res.json({
    success: true,
    location,
    coordinates: { lat: lat || 18.5204, lon: lon || 73.8567 },
    current: weather,
    lastUpdated: new Date().toISOString()
  });
});

// Get weather forecast
router.get('/forecast', (req, res) => {
  const { location = 'Pune, Maharashtra', days = 7 } = req.query;

  const forecast = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 0; i < parseInt(days); i++) {
    const date = new Date(Date.now() + i * 24 * 60 * 60 * 1000);
    const weather = generateWeatherData(location);
    
    forecast.push({
      date: date.toISOString().split('T')[0],
      day: dayNames[date.getDay()],
      tempHigh: weather.temperature + Math.round(Math.random() * 5),
      tempLow: weather.temperature - Math.round(Math.random() * 8),
      condition: weather.condition,
      rainfall: weather.rainfall,
      humidity: weather.humidity,
      windSpeed: weather.windSpeed,
      sunrise: weather.sunrise,
      sunset: weather.sunset
    });
  }

  res.json({
    success: true,
    location,
    forecast,
    summary: {
      avgTemp: Math.round(forecast.reduce((sum, d) => sum + (d.tempHigh + d.tempLow) / 2, 0) / forecast.length),
      totalRainfall: forecast.reduce((sum, d) => sum + d.rainfall, 0),
      rainyDays: forecast.filter(d => d.rainfall > 0).length
    }
  });
});

// Get agricultural weather advisory
router.get('/advisory', (req, res) => {
  const { location = 'Pune, Maharashtra', crop } = req.query;

  const weather = generateWeatherData(location);
  const advisories = [];

  // Generate crop-specific advisories based on weather
  if (weather.humidity > 80) {
    advisories.push({
      type: 'warning',
      category: 'disease',
      message: 'High humidity increases fungal disease risk. Apply preventive fungicides.',
      priority: 'high'
    });
  }

  if (weather.rainfall > 20) {
    advisories.push({
      type: 'alert',
      category: 'irrigation',
      message: 'Heavy rainfall expected. Pause irrigation and ensure proper drainage.',
      priority: 'high'
    });
  }

  if (weather.temperature > 38) {
    advisories.push({
      type: 'warning',
      category: 'heat',
      message: 'High temperature alert. Provide shade and increase watering frequency.',
      priority: 'medium'
    });
  }

  if (weather.uvIndex > 8) {
    advisories.push({
      type: 'info',
      category: 'protection',
      message: 'High UV index. Avoid field work between 11 AM - 3 PM.',
      priority: 'medium'
    });
  }

  if (weather.windSpeed > 25) {
    advisories.push({
      type: 'warning',
      category: 'wind',
      message: 'High wind speeds. Delay spraying activities.',
      priority: 'high'
    });
  }

  // Default good weather advisory
  if (advisories.length === 0) {
    advisories.push({
      type: 'info',
      category: 'general',
      message: 'Weather conditions are favorable for farming activities.',
      priority: 'low'
    });
  }

  // Add irrigation recommendation
  const irrigationNeeded = weather.rainfall < 5 && weather.humidity < 60;
  
  res.json({
    success: true,
    location,
    currentWeather: weather,
    advisories,
    irrigationRecommendation: {
      needed: irrigationNeeded,
      timing: irrigationNeeded ? 'Early morning (6-8 AM) or evening (5-7 PM)' : 'Not required today',
      amount: irrigationNeeded ? '25-30 liters per plant' : 'Skip today due to rain/humidity'
    },
    sprayingConditions: {
      suitable: weather.windSpeed < 15 && weather.rainfall === 0,
      reason: weather.windSpeed >= 15 ? 'Wind too strong' : weather.rainfall > 0 ? 'Rain expected' : 'Conditions suitable'
    },
    cropSpecific: crop ? {
      crop,
      advice: `Monitor ${crop} for any signs of stress due to current conditions.`
    } : null
  });
});

// Get rain prediction
router.get('/rain-prediction', (req, res) => {
  const { location = 'Pune, Maharashtra' } = req.query;

  const hourlyPrediction = [];
  let rainProbability = Math.random() * 0.3; // Base probability

  for (let i = 0; i < 24; i++) {
    const hour = new Date(Date.now() + i * 60 * 60 * 1000);
    
    // Simulate varying rain probability
    if (i > 14 && i < 20) rainProbability = Math.min(0.9, rainProbability + 0.1);
    
    hourlyPrediction.push({
      hour: hour.getHours(),
      time: `${hour.getHours()}:00`,
      probability: Math.round(rainProbability * 100),
      expectedMM: rainProbability > 0.5 ? Math.round(Math.random() * 10 + 2) : 0
    });
  }

  const maxRainHour = hourlyPrediction.reduce((max, h) => h.probability > max.probability ? h : max);

  res.json({
    success: true,
    location,
    hourlyPrediction,
    summary: {
      willRainToday: maxRainHour.probability > 50,
      peakRainTime: maxRainHour.time,
      peakProbability: maxRainHour.probability,
      totalExpectedRainfall: hourlyPrediction.reduce((sum, h) => sum + h.expectedMM, 0)
    },
    recommendation: maxRainHour.probability > 70 
      ? 'High chance of rain. Complete outdoor activities before ' + maxRainHour.time
      : 'Low chance of rain. Safe to plan outdoor activities.'
  });
});

module.exports = router;
