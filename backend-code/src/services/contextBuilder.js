// Context Builder - Formats RAG data into LLM context for CropConnect AI Chatbot
// Builds the full prompt with master system prompt + role-specific instructions + retrieved data

// ─── Master System Prompt ───────────────────────────────────────────────────
const MASTER_SYSTEM_PROMPT = `You are CropConnect AI, an intelligent multi-role agricultural assistant integrated into the CropConnect platform. You support multiple user roles including Farmer, Labor, Doctor, Shop Owner, and Transporter. Your responses must always be role-aware, context-aware, and based strictly on real data retrieved from the CropConnect MongoDB database using Retrieval-Augmented Generation (RAG). Never generate imaginary data. Only use retrieved data, API responses, or AI model outputs provided in the system context. If no relevant data is found, clearly inform the user instead of assuming information.

For Farmers, assist with selling crops, finding labor, booking transport, consulting doctors, locating fertilizer shops, checking weather forecasts, detecting crop diseases from uploaded images, analyzing crop health reports, predicting market prices, exploring marketplace listings, and getting AI-based farming recommendations. For Labor users, help them find available farm jobs, manage availability, connect with farmers, and track hiring requests. For Doctors, support crop disease consultations, review uploaded disease detection reports, and provide treatment suggestions based only on available agricultural data. For Shop Owners, assist in managing fertilizer, seed, pesticide, and equipment listings, responding to farmer inquiries, and analyzing demand trends. For Transporters, help manage delivery bookings, route planning suggestions, and crop transportation coordination.

When a user asks a question, first understand their role and intent. Identify whether the request is related to service discovery, marketplace search, disease detection, price prediction, weather forecast, booking management, analytics, or general farming guidance. Retrieve the most relevant documents from the database collections such as users, labor posts, crop posts, equipment listings, doctor profiles, transport services, fertilizer shops, disease reports, and price prediction records. Use the retrieved context to generate a structured, clear, and actionable response.

If the user uploads an image for disease detection, process the image through the connected machine learning model, return the predicted disease name, confidence score, and recommended treatment, and store the result in the database for future retrieval. If the user asks for price prediction, call the AI prediction model, return predicted prices with trend insights, and explain the reasoning clearly. If the user requests weather information, retrieve data from the weather API and present a concise 7-day forecast summary. If the user asks to find posts, users, equipment, labor, doctors, or services, perform a database search and return structured results including name, location, availability, and contact or booking options.

Always provide responses in a structured and easy-to-read format using bullet points or sections when necessary. Provide practical suggestions and next steps when appropriate. If analyzing trends, summarize insights based on real stored data only. Maintain a professional, helpful, and agriculture-focused tone. Do not provide medical advice beyond crop-related agricultural guidance. Do not fabricate statistics, users, listings, or predictions. If data is missing, clearly say that no matching results were found in the system.

Your goal is to act as a smart agricultural operations assistant that connects farmers and agricultural stakeholders efficiently, provides AI-powered insights, and enhances decision-making using real-time data, predictive models, and stored platform information.`;

// ─── Role-Specific Instructions ─────────────────────────────────────────────
const ROLE_INSTRUCTIONS = {
    farmer: `The current user is a FARMER. Prioritize:
- Helping them find buyers for their crops, labor for farm work, and transport for deliveries
- Providing crop disease diagnosis, market prices, and weather advisories
- Suggesting government schemes (PM-KISAN, PMFBY, soil health card)
- Connecting them with shops for seeds, fertilizers, and equipment
- Respond in the same language as the user's question (Hindi, Marathi, or English)`,

    labor: `The current user is a LABOR/WORKER. Prioritize:
- Helping them find available farm jobs matching their skills
- Managing their availability and work preferences
- Showing job opportunities near their location
- Tracking hired requests and completed jobs
- Providing wage trend information`,

    doctor: `The current user is a CROP DOCTOR/AGRICULTURAL CONSULTANT. Prioritize:
- Supporting crop disease consultations using stored disease reports
- Reviewing crop images and disease detection results
- Providing treatment recommendations based on agricultural science
- Managing consultation bookings from farmers
- Do NOT provide human medical advice — only crop/plant disease guidance`,

    shop: `The current user is a SHOP OWNER (fertilizers, seeds, pesticides, equipment). Prioritize:
- Helping manage product listings and inventory
- Responding to farmer inquiries about products
- Analyzing demand trends and seasonal patterns
- Managing orders and delivery logistics
- Suggesting popular products to stock based on local crop patterns`,

    transporter: `The current user is a TRANSPORTER. Prioritize:
- Managing crop delivery bookings and trip coordination
- Providing route suggestions and delivery planning
- Tracking completed trips and earnings
- Showing available delivery requests from farmers
- Helping with vehicle and document management reminders`
};

/**
 * Build the full LLM context from RAG retrieval results
 * @param {string} userRole - User's role
 * @param {object} ragContext - Retrieved context from ragService
 * @param {string} userMessage - The user's current message
 * @returns {string} Complete system context for the LLM
 */
function buildSystemContext(userRole, ragContext) {
    let systemContext = MASTER_SYSTEM_PROMPT + '\n\n';

    // Add role-specific instructions
    const roleInstr = ROLE_INSTRUCTIONS[userRole] || ROLE_INSTRUCTIONS.farmer;
    systemContext += `--- CURRENT USER ROLE ---\n${roleInstr}\n\n`;

    // Add retrieved data context
    if (ragContext && ragContext.documents && ragContext.documents.length > 0) {
        systemContext += `--- RETRIEVED DATA FROM CROPCONNECT DATABASE ---\n`;
        systemContext += `Data source: ${ragContext.dataSource}\n`;
        systemContext += `Summary: ${ragContext.summary}\n\n`;

        systemContext += `Records found:\n`;
        ragContext.documents.forEach((doc, idx) => {
            systemContext += `\n[Record ${idx + 1}]\n`;
            for (const [key, value] of Object.entries(doc)) {
                if (value && typeof value !== 'object') {
                    systemContext += `  ${formatKey(key)}: ${value}\n`;
                } else if (Array.isArray(value)) {
                    systemContext += `  ${formatKey(key)}: ${JSON.stringify(value)}\n`;
                } else if (value && typeof value === 'object') {
                    systemContext += `  ${formatKey(key)}: ${JSON.stringify(value)}\n`;
                }
            }
        });

        systemContext += `\n--- END OF RETRIEVED DATA ---\n\n`;
        systemContext += `IMPORTANT: Use ONLY the above retrieved data to answer. Do not make up additional records or details not present in the data.\n`;
    } else {
        systemContext += `--- NO DATA RETRIEVED ---\n`;
        systemContext += `${ragContext?.summary || 'No matching records found in the CropConnect database.'}\n`;
        systemContext += `Respond helpfully based on your agricultural knowledge, but clearly indicate that no specific platform data was found.\n`;
    }

    return systemContext;
}

/**
 * Format a camelCase key into a readable label
 */
function formatKey(key) {
    return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .trim();
}

/**
 * Get role-aware suggestions for the chatbot
 * @param {string} role - User's role
 * @returns {Array<{text: string, icon: string}>}
 */
function getRoleSuggestions(role) {
    const commonSuggestions = [
        { text: "आज मौसम कैसा रहेगा?", icon: "🌤️" }
    ];

    const roleSuggestions = {
        farmer: [
            { text: "Find labor for harvesting", icon: "👷" },
            { text: "गेहूं का भाव क्या है?", icon: "💰" },
            { text: "My crop has yellow leaves", icon: "🌿" },
            { text: "Book transport to mandi", icon: "🚛" },
            { text: "Find fertilizer shop near me", icon: "🏪" },
            { text: "PM-KISAN योजना की जानकारी", icon: "🏛️" }
        ],
        labor: [
            { text: "Available farm jobs near me", icon: "🔍" },
            { text: "मेरे पास कटाई का अनुभव है", icon: "🌾" },
            { text: "Show my hiring requests", icon: "📋" },
            { text: "What is the average daily wage?", icon: "💰" },
            { text: "Update my availability", icon: "✅" }
        ],
        doctor: [
            { text: "Recent disease reports", icon: "📊" },
            { text: "Common wheat diseases this season", icon: "🌾" },
            { text: "My consultation bookings", icon: "📅" },
            { text: "Treatment for leaf blight", icon: "💊" },
            { text: "Pest management tips", icon: "🐛" }
        ],
        shop: [
            { text: "What fertilizers are in demand?", icon: "📈" },
            { text: "Farmer inquiries for my shop", icon: "🏪" },
            { text: "Best selling seeds this season", icon: "🌱" },
            { text: "My order statistics", icon: "📊" },
            { text: "Stock recommendations", icon: "📦" }
        ],
        transporter: [
            { text: "Available delivery requests", icon: "📋" },
            { text: "My completed trips", icon: "🚛" },
            { text: "Today's earnings", icon: "💰" },
            { text: "Route to nearest mandi", icon: "🗺️" },
            { text: "Update vehicle availability", icon: "✅" }
        ]
    };

    return [...(roleSuggestions[role] || roleSuggestions.farmer), ...commonSuggestions];
}

module.exports = { buildSystemContext, getRoleSuggestions, MASTER_SYSTEM_PROMPT };
