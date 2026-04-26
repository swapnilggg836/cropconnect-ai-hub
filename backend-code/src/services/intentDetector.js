// Intent Detection & Entity Extraction for CropConnect AI RAG Chatbot
// Detects user intent, role context, and extracts entities from messages

const INTENT_PATTERNS = {
  service_search: {
    keywords: [
      'find', 'search', 'looking for', 'need', 'want', 'hire', 'book',
      'available', 'nearby', 'near me', 'locate', 'where',
      // Hindi
      'खोजें', 'ढूंढ', 'चाहिए', 'मिलेंगे', 'कहां', 'उपलब्ध', 'बुक',
      // Marathi
      'शोधा', 'हवे', 'कुठे'
    ],
    subPatterns: {
      labor: ['labor', 'labour', 'laborer', 'labourer', 'worker', 'workers', 'मजदूर', 'काम', 'कामगार', 'harvesting', 'plowing', 'weeding', 'कटाई', 'जुताई'],
      transport: ['transport', 'truck', 'vehicle', 'delivery', 'shipping', 'गाड़ी', 'ट्रक', 'परिवहन', 'ढुलाई', 'ट्रांसपोर्ट'],
      doctor: ['doctor', 'consultant', 'expert', 'specialist', 'डॉक्टर', 'विशेषज्ञ', 'सलाहकार', 'crop doctor'],
      shop: ['shop', 'store', 'fertilizer shop', 'seed shop', 'दुकान', 'खाद की दुकान', 'बीज की दुकान', 'pesticide']
    }
  },
  marketplace: {
    keywords: [
      'buy', 'sell', 'price', 'cost', 'rate', 'marketplace', 'listing',
      'crop', 'product', 'equipment', 'seed', 'fertilizer',
      // Hindi
      'खरीद', 'बेच', 'कीमत', 'भाव', 'दाम', 'बाज़ार', 'मंडी', 'फसल',
      'उपकरण', 'बीज', 'खाद', 'rate'
    ]
  },
  disease_detection: {
    keywords: [
      'disease', 'infection', 'pest', 'leaf', 'wilting', 'yellow', 'spots',
      'blight', 'rot', 'fungus', 'insect', 'affected', 'damaged',
      // Hindi
      'बीमारी', 'रोग', 'कीट', 'पत्ती', 'मुरझा', 'पीला', 'धब्बे',
      'झुलसा', 'सड़न', 'फफूंद', 'कीड़ा',
      // Image related
      'image', 'photo', 'picture', 'detect', 'identify', 'scan', 'check'
    ]
  },
  price_prediction: {
    keywords: [
      'predict', 'prediction', 'forecast', 'trend', 'future price',
      'best time to sell', 'when to sell', 'price trend', 'market trend',
      // Hindi
      'भविष्यवाणी', 'भविष्य', 'कब बेचें', 'ट्रेंड', 'अनुमान',
      'बढ़ेगा', 'गिरेगा', 'उतार-चढ़ाव'
    ]
  },
  weather: {
    keywords: [
      'weather', 'rain', 'temperature', 'humidity', 'forecast', 'climate',
      'monsoon', 'frost', 'wind', 'storm',
      // Hindi
      'मौसम', 'बारिश', 'तापमान', 'आर्द्रता', 'पूर्वानुमान',
      'मानसून', 'पाला', 'हवा', 'तूफान', 'ओले'
    ]
  },
  booking_management: {
    keywords: [
      'booking', 'my booking', 'cancel', 'status', 'track',
      'appointment', 'schedule', 'order',
      // Hindi
      'बुकिंग', 'मेरी बुकिंग', 'रद्द', 'स्थिति', 'ट्रैक', 'अपॉइंटमेंट'
    ]
  },
  analytics: {
    keywords: [
      'analytics', 'statistics', 'report', 'performance', 'summary',
      'how many', 'total', 'average', 'earnings', 'revenue',
      // Hindi
      'विश्लेषण', 'रिपोर्ट', 'आंकड़े', 'कुल', 'औसत', 'कमाई'
    ]
  },
  general_farming: {
    keywords: [
      'farming', 'agriculture', 'cultivation', 'soil', 'irrigation',
      'organic', 'technique', 'method', 'advice', 'tip', 'guide', 'how to',
      'government', 'scheme', 'subsidy', 'pm kisan', 'pmfby',
      // Hindi
      'खेती', 'कृषि', 'मिट्टी', 'सिंचाई', 'जैविक', 'तकनीक',
      'सलाह', 'सुझाव', 'सरकारी', 'योजना', 'सब्सिडी'
    ]
  }
};

// Crop names for entity extraction
const CROP_NAMES = [
  'wheat', 'rice', 'cotton', 'soybean', 'sugarcane', 'maize', 'barley',
  'jowar', 'bajra', 'ragi', 'tomato', 'potato', 'onion', 'cabbage',
  'cauliflower', 'brinjal', 'spinach', 'mango', 'banana', 'apple',
  'orange', 'grapes', 'pomegranate', 'guava', 'papaya',
  'chana', 'moong', 'urad', 'masoor', 'arhar', 'groundnut', 'mustard',
  'sunflower', 'turmeric', 'cumin', 'coriander', 'pepper',
  // Hindi
  'गेहूं', 'चावल', 'कपास', 'सोयाबीन', 'गन्ना', 'मक्का', 'जौ',
  'ज्वार', 'बाजरा', 'रागी', 'टमाटर', 'आलू', 'प्याज',
  'आम', 'केला', 'सेब', 'संतरा', 'अंगूर', 'अनार',
  'चना', 'मूंग', 'उड़द', 'मसूर', 'अरहर', 'मूंगफली', 'सरसों',
  'हल्दी', 'जीरा', 'धनिया', 'मिर्च'
];

// Indian states for location extraction
const INDIAN_STATES = [
  'maharashtra', 'punjab', 'haryana', 'uttar pradesh', 'madhya pradesh',
  'rajasthan', 'gujarat', 'karnataka', 'tamil nadu', 'andhra pradesh',
  'telangana', 'kerala', 'west bengal', 'bihar', 'odisha', 'assam',
  'chhattisgarh', 'jharkhand', 'uttarakhand', 'himachal pradesh', 'goa',
  // Hindi
  'महाराष्ट्र', 'पंजाब', 'हरियाणा', 'उत्तर प्रदेश', 'मध्य प्रदेश',
  'राजस्थान', 'गुजरात', 'कर्नाटक', 'बिहार'
];

// Major cities
const CITIES = [
  'mumbai', 'pune', 'delhi', 'jaipur', 'lucknow', 'chandigarh',
  'ahmedabad', 'bangalore', 'hyderabad', 'chennai', 'kolkata',
  'nagpur', 'nashik', 'indore', 'bhopal', 'patna', 'varanasi',
  // Hindi
  'मुंबई', 'पुणे', 'दिल्ली', 'जयपुर', 'लखनऊ', 'नागपुर', 'नासिक'
];

/**
 * Detect the primary intent from a user message
 * @param {string} message - User's message text
 * @returns {{ intent: string, confidence: number, subIntent: string|null, entities: object }}
 */
function detectIntent(message) {
  const messageLower = message.toLowerCase();
  const scores = {};

  // Score each intent
  for (const [intent, config] of Object.entries(INTENT_PATTERNS)) {
    let score = 0;
    for (const keyword of config.keywords) {
      if (messageLower.includes(keyword.toLowerCase())) {
        score += 1;
      }
    }
    scores[intent] = score;
  }

  // Find the best-matching intent
  let bestIntent = 'general_farming';
  let bestScore = 0;
  for (const [intent, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  // Detect sub-intent for service search
  let subIntent = null;
  if (bestIntent === 'service_search' && INTENT_PATTERNS.service_search.subPatterns) {
    for (const [sub, keywords] of Object.entries(INTENT_PATTERNS.service_search.subPatterns)) {
      for (const kw of keywords) {
        if (messageLower.includes(kw.toLowerCase())) {
          subIntent = sub;
          break;
        }
      }
      if (subIntent) break;
    }
  }

  // Extract entities
  const entities = extractEntities(messageLower);

  return {
    intent: bestIntent,
    confidence: bestScore > 0 ? Math.min(bestScore / 3, 1.0) : 0.3,
    subIntent,
    entities
  };
}

/**
 * Extract named entities from a message (crops, locations, etc.)
 * @param {string} messageLower - Lowercased message
 * @returns {{ crops: string[], locations: string[], cities: string[] }}
 */
function extractEntities(messageLower) {
  const crops = [];
  const locations = [];
  const cities = [];

  for (const crop of CROP_NAMES) {
    if (messageLower.includes(crop.toLowerCase())) {
      crops.push(crop);
    }
  }

  for (const state of INDIAN_STATES) {
    if (messageLower.includes(state.toLowerCase())) {
      locations.push(state);
    }
  }

  for (const city of CITIES) {
    if (messageLower.includes(city.toLowerCase())) {
      cities.push(city);
    }
  }

  return { crops, locations, cities };
}

/**
 * Detect the language of the message
 * @param {string} message
 * @returns {'en'|'hi'|'mr'}
 */
function detectLanguage(message) {
  // Devanagari script range
  const hasDevanagari = /[\u0900-\u097F]/.test(message);
  if (hasDevanagari) {
    // Simple heuristic: Marathi-specific words
    const marathiWords = ['आहे', 'नाही', 'काय', 'कसे', 'मला', 'तुम्ही'];
    const isMarathi = marathiWords.some(w => message.includes(w));
    return isMarathi ? 'mr' : 'hi';
  }
  return 'en';
}

module.exports = { detectIntent, extractEntities, detectLanguage };
