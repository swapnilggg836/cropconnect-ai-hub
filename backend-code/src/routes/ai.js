// CropConnect AI RAG Chatbot Routes - Full RAG Integration
const express = require('express');
const { detectIntent, detectLanguage } = require('../services/intentDetector');
const { retrieveContext } = require('../services/ragService');
const { buildSystemContext, getRoleSuggestions } = require('../services/contextBuilder');

const router = express.Router();

// ─── Role-aware mock responses (fallback when OpenAI is unavailable) ────────
const getMockResponse = (message, role, ragContext) => {
  const messageLower = message.toLowerCase();
  const hasHindi = /[\u0900-\u097F]/.test(message);
  const lang = hasHindi ? 'hi' : 'en';

  // If RAG has real data, format it nicely even without OpenAI
  if (ragContext && ragContext.documents && ragContext.documents.length > 0) {
    return formatRagAsPlainText(ragContext, lang);
  }

  // Fallback mock responses by topic
  const responses = {
    disease: {
      en: "🌿 **Crop Disease Help**\n\nFor plant diseases:\n1. 📸 Take a clear photo of affected leaves\n2. 🔍 Use our Disease Detection feature in the app\n3. 💊 Apply recommended treatment within 24 hours\n4. 👀 Monitor plant recovery\n\nCommon treatments: Neem oil spray (5ml/L), Mancozeb (2.5g/L), Copper fungicides.\n\n💡 Upload an image in the Disease Detection section for AI-powered diagnosis.",
      hi: "🌿 **फसल रोग सहायता**\n\nपौधों की बीमारियों के लिए:\n1. 📸 प्रभावित पत्तियों की साफ तस्वीर लें\n2. 🔍 ऐप में रोग पहचान फीचर का उपयोग करें\n3. 💊 24 घंटे के भीतर उपचार करें\n4. 👀 पौधे की रिकवरी देखें\n\nआम उपचार: नीम तेल स्प्रे (5ml/L), मैंकोज़ेब (2.5g/L)\n\n💡 AI निदान के लिए रोग पहचान सेक्शन में तस्वीर अपलोड करें।"
    },
    price: {
      en: "💰 **Market Price Information**\n\n• 📊 Check our Market Analysis section for live mandi prices\n• 📈 Use Price Prediction for AI-powered forecasting\n• 💡 Current trend: Wheat and rice prices showing upward movement\n• ⏰ Best time to sell is typically when demand peaks\n\nUse the Market Analytics feature for detailed trend analysis.",
      hi: "💰 **बाजार मूल्य जानकारी**\n\n• 📊 लाइव मंडी भाव के लिए मार्केट एनालिसिस देखें\n• 📈 AI पूर्वानुमान के लिए प्राइस प्रेडिक्शन का उपयोग करें\n• 💡 वर्तमान: गेहूं और चावल की कीमतें बढ़ रही हैं\n• ⏰ बेचने का सबसे अच्छा समय मांग चरम पर होने पर है"
    },
    weather: {
      en: "🌤️ **Weather Advisory**\n\n• Check our Weather section for 7-day forecast\n• 🚫 Avoid spraying before expected rainfall\n• 💧 Best irrigation time: early morning or evening\n• ❄️ Protect crops if frost warning is active\n• 🌡️ Monitor temperature for optimal crop growth",
      hi: "🌤️ **मौसम सलाह**\n\n• 7-दिन के पूर्वानुमान के लिए वेदर सेक्शन देखें\n• 🚫 बारिश से पहले स्प्रे न करें\n• 💧 सिंचाई का अच्छा समय: सुबह या शाम\n• ❄️ पाला चेतावनी पर फसलों को बचाएं"
    },
    fertilizer: {
      en: "🌱 **Fertilizer Recommendations**\n\n• 🧪 Conduct soil testing first (available at agriculture office)\n• 🌾 For wheat: DAP at sowing, Urea in 2-3 splits\n• 🌿 Organic option: Well-decomposed FYM @ 10 tonnes/hectare\n• ⚠️ Avoid over-fertilization - it reduces yield\n\nVisit nearby fertilizer shops on CropConnect to compare prices.",
      hi: "🌱 **खाद सिफारिशें**\n\n• 🧪 पहले मिट्टी की जांच करवाएं (कृषि कार्यालय में उपलब्ध)\n• 🌾 गेहूं के लिए: बुवाई पर DAP, यूरिया 2-3 बार में\n• 🌿 जैविक: गोबर खाद @ 10 टन/हेक्टेयर\n• ⚠️ अधिक खाद से बचें - उपज कम होती है"
    },
    labor: {
      en: "👷 **Finding Labor**\n\n• Use Labor Finder in the Services section\n• 🔍 Filter by skill (harvesting, plowing, spraying, etc.)\n• ⭐ Check ratings and reviews before hiring\n• 💬 Negotiate wages through in-app chat\n• 📅 Book in advance during peak harvest seasons",
      hi: "👷 **मजदूर खोजें**\n\n• सर्विसेज में लेबर फाइंडर का उपयोग करें\n• 🔍 कौशल के अनुसार फिल्टर करें (कटाई, जुताई, स्प्रे)\n• ⭐ भाड़े से पहले रेटिंग देखें\n• 💬 ऐप चैट से मजदूरी तय करें\n• 📅 व्यस्त सीजन में पहले से बुक करें"
    },
    default: {
      en: `🌾 **CropConnect AI Assistant** (${getRoleLabel(role)})\n\nI can help you with:\n• 🌿 Crop diseases and treatments\n• 💰 Market prices and predictions\n• 🌤️ Weather-based farming advice\n• 🌱 Fertilizer recommendations\n• 👷 Finding labor and transport\n• 🏪 Locating fertilizer shops\n• 🏛️ Government schemes info\n\nAsk me anything about farming and agricultural services!`,
      hi: `🌾 **CropConnect AI सहायक** (${getRoleLabelHi(role)})\n\nमैं मदद कर सकता हूं:\n• 🌿 फसल रोग और उपचार\n• 💰 बाजार भाव और भविष्यवाणी\n• 🌤️ मौसम आधारित कृषि सलाह\n• 🌱 खाद सिफारिशें\n• 👷 मजदूर और परिवहन खोजें\n• 🏪 खाद की दुकान खोजें\n• 🏛️ सरकारी योजनाएं\n\nखेती और कृषि सेवाओं के बारे में कुछ भी पूछें!`
    }
  };

  // Detect topic
  let topic = 'default';
  if (/disease|बीमारी|रोग|pest|कीट|leaf|पत्ती|infection|फफूंद/.test(messageLower)) {
    topic = 'disease';
  } else if (/price|कीमत|भाव|mandi|मंडी|sell|बेच|market|rate|दाम/.test(messageLower)) {
    topic = 'price';
  } else if (/weather|मौसम|rain|बारिश|temperature|तापमान|forecast/.test(messageLower)) {
    topic = 'weather';
  } else if (/fertilizer|खाद|urea|यूरिया|dap|npk/.test(messageLower)) {
    topic = 'fertilizer';
  } else if (/labor|मजदूर|worker|काम|hire|भाड़/.test(messageLower)) {
    topic = 'labor';
  }

  return responses[topic][lang];
};

/**
 * Format RAG context as plain text response (when OpenAI is not available)
 */
function formatRagAsPlainText(ragContext, lang) {
  const isHindi = lang === 'hi';
  let response = '';

  const header = isHindi ? '📊 **CropConnect डेटाबेस से परिणाम:**' : '📊 **Results from CropConnect Database:**';
  response += header + '\n\n';

  if (ragContext.summary) {
    response += `${ragContext.summary}\n\n`;
  }

  ragContext.documents.forEach((doc, idx) => {
    if (doc.type === 'labor') {
      response += `**${idx + 1}. ${doc.name}**\n`;
      response += `   • Skills: ${doc.skills}\n`;
      response += `   • Wage: ${doc.wage}\n`;
      response += `   • Location: ${doc.location}\n`;
      response += `   • Rating: ${doc.rating} | Experience: ${doc.experience}\n`;
      response += `   • Contact: ${doc.phone}\n\n`;
    } else if (doc.type === 'transporter') {
      response += `**${idx + 1}. ${doc.name}**\n`;
      response += `   • Vehicle: ${doc.vehicleType} (${doc.vehicleNumber})\n`;
      response += `   • Capacity: ${doc.capacity}\n`;
      response += `   • Rate: ${doc.pricePerKm}\n`;
      response += `   • Area: ${doc.serviceArea}\n`;
      response += `   • Rating: ${doc.rating}\n\n`;
    } else if (doc.type === 'doctor') {
      response += `**${idx + 1}. ${doc.name}**\n`;
      response += `   • Specialization: ${doc.specialization}\n`;
      response += `   • Experience: ${doc.experience}\n`;
      response += `   • Fee: ${doc.fee}\n`;
      response += `   • Location: ${doc.location}\n`;
      response += `   • Rating: ${doc.rating}\n\n`;
    } else if (doc.type === 'shop') {
      response += `**${idx + 1}. ${doc.name}**\n`;
      response += `   • Type: ${doc.shopType}\n`;
      response += `   • Owner: ${doc.owner}\n`;
      response += `   • Location: ${doc.location}\n`;
      response += `   • Delivery: ${doc.deliveryAvailable}\n`;
      response += `   • Contact: ${doc.phone}\n\n`;
    } else if (doc.type === 'marketplace_post') {
      response += `**${idx + 1}. ${doc.title}**\n`;
      response += `   • Type: ${doc.postType} | Category: ${doc.category}\n`;
      response += `   • Price: ${doc.price}\n`;
      response += `   • Quantity: ${doc.quantity}\n`;
      response += `   • Location: ${doc.location}\n`;
      response += `   • Seller: ${doc.seller} | Posted: ${doc.postedOn}\n\n`;
    } else if (doc.type === 'booking') {
      response += `**${idx + 1}. ${doc.bookingType} Booking**\n`;
      response += `   • Status: ${doc.status}\n`;
      response += `   • Date: ${doc.scheduledDate}\n`;
      response += `   • Price: ${doc.estimatedPrice}\n`;
      response += `   • Payment: ${doc.paymentStatus}\n\n`;
    } else {
      // Generic document formatting (analytics, etc.)
      response += `**${isHindi ? 'डेटा' : 'Data'}:**\n`;
      for (const [key, value] of Object.entries(doc)) {
        response += `   • ${key}: ${value}\n`;
      }
      response += '\n';
    }
  });

  // Add helpful next steps
  response += isHindi
    ? '\n💡 **अगला कदम:** अधिक विवरण के लिए ऐप में संबंधित सेक्शन देखें या किसी भी सेवा प्रदाता से चैट करें।'
    : '\n💡 **Next Steps:** Visit the relevant section in the app for more details, or start a chat with any service provider.';

  return response;
}

function getRoleLabel(role) {
  const labels = {
    farmer: 'Farmer Mode', labor: 'Labor Mode', doctor: 'Doctor Mode',
    shop: 'Shop Owner Mode', transporter: 'Transporter Mode'
  };
  return labels[role] || 'Farmer Mode';
}

function getRoleLabelHi(role) {
  const labels = {
    farmer: 'किसान', labor: 'मजदूर', doctor: 'डॉक्टर',
    shop: 'दुकानदार', transporter: 'ट्रांसपोर्टर'
  };
  return labels[role] || 'किसान';
}

// ─── Main Chat Endpoint (RAG-enabled) ──────────────────────────────────────
router.post('/chat', async (req, res) => {
  try {
    const { message, history = [], userId = null, userRole = 'farmer' } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    // Step 1: Detect intent and extract entities
    const { intent, subIntent, entities, confidence } = detectIntent(message);
    const language = detectLanguage(message);

    // Step 2: RAG retrieval from MongoDB
    let ragContext = null;
    try {
      ragContext = await retrieveContext(intent, subIntent, userRole, entities, userId, message);
    } catch (ragError) {
      console.error('RAG retrieval error:', ragError.message);
      ragContext = { documents: [], summary: 'Database unavailable.', dataSource: 'error' };
    }

    // Step 3: Build LLM context with system prompt + RAG data
    let response;
    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey && geminiKey !== 'your_gemini_api_key_here') {
      try {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(geminiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

        const systemContext = buildSystemContext(userRole, ragContext);

        // Build conversation for Gemini
        const conversationParts = [];
        if (history && history.length > 0) {
          history.slice(-10).forEach(m => {
            conversationParts.push(`${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`);
          });
        }

        const fullPrompt = `${systemContext}\n\n${conversationParts.length > 0 ? 'Previous conversation:\n' + conversationParts.join('\n') + '\n\n' : ''}User: ${message}\n\nAssistant:`;

        // Retry logic for 429 rate limit errors
        let lastError = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const result = await model.generateContent(fullPrompt);
            const geminiResponse = result.response;
            response = geminiResponse.text();
            lastError = null;
            break;
          } catch (retryErr) {
            lastError = retryErr;
            if (retryErr.message && retryErr.message.includes('429') && attempt < 2) {
              console.log(`Gemini rate limited, retrying in ${(attempt + 1) * 3}s... (attempt ${attempt + 1}/3)`);
              await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 3000));
            } else {
              break;
            }
          }
        }

        if (lastError) {
          console.error('Gemini API error after retries:', lastError.message);
          response = getMockResponse(message, userRole, ragContext);
        }
      } catch (apiError) {
        console.error('Gemini API error:', apiError.message);
        response = getMockResponse(message, userRole, ragContext);
      }
    } else {
      // Use RAG-aware mock response
      response = getMockResponse(message, userRole, ragContext);
    }

    res.json({
      success: true,
      response,
      metadata: {
        intent,
        subIntent,
        confidence,
        language,
        dataSource: ragContext?.dataSource || 'none',
        documentsRetrieved: ragContext?.documents?.length || 0
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Role-Aware Suggestions ─────────────────────────────────────────────────
router.get('/suggestions', (req, res) => {
  const role = req.query.role || 'farmer';
  const suggestions = getRoleSuggestions(role);

  res.json({ success: true, suggestions, role });
});

// ─── Health Check ────────────────────────────────────────────────────────────
router.get('/health', (req, res) => {
  const hasGemini = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here';

  res.json({
    success: true,
    status: 'ok',
    geminiConfigured: hasGemini,
    mode: hasGemini ? 'rag+gemini' : 'rag+mock',
    features: {
      ragRetrieval: true,
      intentDetection: true,
      roleAwareness: true,
      multiLanguage: true
    }
  });
});

module.exports = router;
