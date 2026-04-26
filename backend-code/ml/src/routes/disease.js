const express = require('express');
const router = express.Router();
const multer = require('multer');

// Configure multer for image uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'), false);
    }
  }
});

// Disease database with treatments
const diseaseDatabase = {
  'leaf_blight': {
    name: 'Leaf Blight',
    nameHindi: 'पत्ती झुलसा',
    severity: 'medium',
    description: 'A fungal disease causing brown lesions on leaves',
    symptoms: ['Brown spots on leaves', 'Wilting', 'Yellow halos around spots'],
    causes: ['Humid conditions', 'Poor air circulation', 'Infected seeds'],
    treatment: [
      'Apply copper-based fungicide (2g/L water)',
      'Remove and destroy infected leaves',
      'Improve air circulation between plants',
      'Avoid overhead irrigation'
    ],
    preventiveMeasures: [
      'Use disease-free seeds',
      'Crop rotation with non-host crops',
      'Proper spacing between plants'
    ],
    pesticides: ['Mancozeb', 'Copper Oxychloride', 'Carbendazim'],
    estimatedRecoveryDays: 14
  },
  'powdery_mildew': {
    name: 'Powdery Mildew',
    nameHindi: 'चूर्णिल आसिता',
    severity: 'low',
    description: 'White powdery coating on leaf surfaces',
    symptoms: ['White powder on leaves', 'Curling leaves', 'Stunted growth'],
    causes: ['High humidity', 'Overcrowded plants', 'Low light conditions'],
    treatment: [
      'Spray sulfur-based fungicide',
      'Apply neem oil solution (5ml/L water)',
      'Remove heavily infected parts'
    ],
    preventiveMeasures: [
      'Ensure proper sunlight',
      'Avoid wetting leaves during irrigation',
      'Apply potassium bicarbonate preventively'
    ],
    pesticides: ['Sulfur WP', 'Karathane', 'Hexaconazole'],
    estimatedRecoveryDays: 10
  },
  'bacterial_wilt': {
    name: 'Bacterial Wilt',
    nameHindi: 'जीवाणु म्लानि',
    severity: 'high',
    description: 'Severe bacterial infection causing rapid wilting',
    symptoms: ['Sudden wilting', 'Brown vascular tissues', 'Slimy bacterial ooze'],
    causes: ['Contaminated soil', 'Infected transplants', 'Water-logged conditions'],
    treatment: [
      'Remove and destroy infected plants immediately',
      'Treat soil with bio-agents like Pseudomonas',
      'Apply Streptomycin sulfate (0.5g/L water)',
      'Improve soil drainage'
    ],
    preventiveMeasures: [
      'Use resistant varieties',
      'Rotate with non-solanaceous crops for 3+ years',
      'Avoid water stagnation'
    ],
    pesticides: ['Streptocycline', 'Copper Hydroxide'],
    estimatedRecoveryDays: 21
  },
  'rust': {
    name: 'Rust Disease',
    nameHindi: 'किट्ट रोग',
    severity: 'medium',
    description: 'Fungal disease causing rust-colored pustules',
    symptoms: ['Orange-brown pustules on leaves', 'Premature leaf fall', 'Reduced yield'],
    causes: ['Humid weather', 'Excessive nitrogen', 'Continuous cropping'],
    treatment: [
      'Apply Propiconazole fungicide (1ml/L water)',
      'Remove infected plant debris',
      'Spray Mancozeb as preventive'
    ],
    preventiveMeasures: [
      'Plant resistant varieties',
      'Avoid excess nitrogen fertilization',
      'Early sowing to escape disease period'
    ],
    pesticides: ['Propiconazole', 'Tebuconazole', 'Triadimefon'],
    estimatedRecoveryDays: 12
  },
  'healthy': {
    name: 'Healthy Plant',
    nameHindi: 'स्वस्थ पौधा',
    severity: 'none',
    description: 'No disease detected. Plant appears healthy.',
    symptoms: [],
    causes: [],
    treatment: ['Continue regular care and monitoring'],
    preventiveMeasures: ['Maintain proper watering', 'Regular nutrient supply', 'Monitor for pests'],
    pesticides: [],
    estimatedRecoveryDays: 0
  }
};

// Detect disease from image
router.post('/detect', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image is required' });
    }

    // Simulate ML model processing time
    await new Promise(resolve => setTimeout(resolve, 2000));

    // In production, this would call an actual ML model (TensorFlow, PyTorch, etc.)
    // For now, we simulate with random detection
    const diseases = Object.keys(diseaseDatabase);
    const detectedDiseaseKey = diseases[Math.floor(Math.random() * diseases.length)];
    const detectedDisease = diseaseDatabase[detectedDiseaseKey];
    
    // Simulate confidence scores
    const confidence = detectedDiseaseKey === 'healthy' 
      ? 0.95 + Math.random() * 0.05 
      : 0.75 + Math.random() * 0.20;

    const result = {
      success: true,
      diseaseKey: detectedDiseaseKey,
      disease: detectedDisease.name,
      diseaseHindi: detectedDisease.nameHindi,
      confidence: parseFloat(confidence.toFixed(2)),
      severity: detectedDisease.severity,
      description: detectedDisease.description,
      symptoms: detectedDisease.symptoms,
      causes: detectedDisease.causes,
      treatment: detectedDisease.treatment,
      preventiveMeasures: detectedDisease.preventiveMeasures,
      recommendedPesticides: detectedDisease.pesticides,
      estimatedRecoveryDays: detectedDisease.estimatedRecoveryDays,
      analyzedAt: new Date().toISOString(),
      modelVersion: '1.0.0'
    };

    res.json(result);
  } catch (error) {
    console.error('Disease detection error:', error);
    res.status(500).json({ success: false, message: 'Error processing image' });
  }
});

// Get all known diseases
router.get('/database', (req, res) => {
  const diseases = Object.entries(diseaseDatabase)
    .filter(([key]) => key !== 'healthy')
    .map(([key, value]) => ({
      key,
      name: value.name,
      nameHindi: value.nameHindi,
      severity: value.severity,
      description: value.description
    }));
  
  res.json({ success: true, diseases });
});

// Get specific disease info
router.get('/info/:diseaseKey', (req, res) => {
  const { diseaseKey } = req.params;
  const disease = diseaseDatabase[diseaseKey];
  
  if (!disease) {
    return res.status(404).json({ success: false, message: 'Disease not found' });
  }

  res.json({ success: true, ...disease });
});

// Get treatment recommendations for a disease
router.get('/treatment/:diseaseKey', (req, res) => {
  const { diseaseKey } = req.params;
  const disease = diseaseDatabase[diseaseKey];
  
  if (!disease) {
    return res.status(404).json({ success: false, message: 'Disease not found' });
  }

  res.json({
    success: true,
    disease: disease.name,
    treatment: disease.treatment,
    preventiveMeasures: disease.preventiveMeasures,
    recommendedPesticides: disease.pesticides,
    estimatedRecoveryDays: disease.estimatedRecoveryDays
  });
});

module.exports = router;
