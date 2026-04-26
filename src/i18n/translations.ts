// Translation types and keys for CropConnect AI
export type Language = 'en' | 'hi' | 'mr';

export interface TranslationKeys {
  // Common
  appName: string;
  welcome: string;
  login: string;
  signup: string;
  logout: string;
  profile: string;
  settings: string;
  notifications: string;
  search: string;
  cancel: string;
  save: string;
  submit: string;
  loading: string;
  error: string;
  success: string;

  // Navigation
  dashboard: string;
  feed: string;
  marketplace: string;
  messages: string;
  services: string;
  aiAdvisor: string;
  weather: string;

  // Auth
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  forgotPassword: string;
  rememberMe: string;
  noAccount: string;
  haveAccount: string;
  selectRole: string;
  uploadAvatar: string;

  // Roles
  farmer: string;
  labor: string;
  doctor: string;
  shop: string;
  transporter: string;

  // Services
  laborFinder: string;
  doctorConsultation: string;
  fertilizerShops: string;
  transport: string;
  weatherForecast: string;
  diseaseDetection: string;
  aiPricePrediction: string;
  aiChatbot: string;
  marketAnalytics: string;
  shopOwner: string;

  // Feed
  createPost: string;
  createReel: string;
  like: string;
  comment: string;
  share: string;
  viewComments: string;
  writeComment: string;

  // Weather
  temperature: string;
  humidity: string;
  rainfall: string;
  wind: string;
  forecast: string;

  // Marketplace
  crops: string;
  seeds: string;
  fertilizers: string;
  equipment: string;
  buyNow: string;
  addToCart: string;

  // Misc
  location: string;
  price: string;
  contact: string;
  available: string;
  notAvailable: string;
  viewAll: string;
  filterBy: string;
  sortBy: string;
}

export const translations: Record<Language, TranslationKeys> = {
  en: {
    // Common
    appName: 'CropConnect AI',
    welcome: 'Welcome',
    login: 'Login',
    signup: 'Sign Up',
    logout: 'Logout',
    profile: 'Profile',
    settings: 'Settings',
    notifications: 'Notifications',
    search: 'Search',
    cancel: 'Cancel',
    save: 'Save',
    submit: 'Submit',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',

    // Navigation
    dashboard: 'Dashboard',
    feed: 'Feed',
    marketplace: 'Marketplace',
    messages: 'Messages',
    services: 'Services',
    aiAdvisor: 'AI Advisor',
    weather: 'Weather',

    // Auth
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    phoneNumber: 'Phone Number',
    forgotPassword: 'Forgot Password?',
    rememberMe: 'Remember Me',
    noAccount: "Don't have an account?",
    haveAccount: 'Already have an account?',
    selectRole: 'Select Your Role',
    uploadAvatar: 'Upload Photo',

    // Roles
    farmer: 'Farmer',
    labor: 'Labor',
    doctor: 'Doctor',
    shop: 'Shop Owner',
    transporter: 'Transporter',

    // Services
    laborFinder: 'Find Labor',
    doctorConsultation: 'Doctor Consultation',
    fertilizerShops: 'Fertilizer Shops',
    transport: 'Transport',
    weatherForecast: 'Weather Forecast',
    diseaseDetection: 'Disease Detection',
    aiPricePrediction: 'AI Price Prediction',
    aiChatbot: 'AI Chatbot',
    marketAnalytics: 'Market Analytics',
    shopOwner: 'Shop Owner Services',

    // Feed
    createPost: 'Create Post',
    createReel: 'Create Reel',
    like: 'Like',
    comment: 'Comment',
    share: 'Share',
    viewComments: 'View Comments',
    writeComment: 'Write a comment...',

    // Weather
    temperature: 'Temperature',
    humidity: 'Humidity',
    rainfall: 'Rainfall',
    wind: 'Wind',
    forecast: 'Forecast',

    // Marketplace
    crops: 'Crops',
    seeds: 'Seeds',
    fertilizers: 'Fertilizers',
    equipment: 'Equipment',
    buyNow: 'Buy Now',
    addToCart: 'Add to Cart',

    // Misc
    location: 'Location',
    price: 'Price',
    contact: 'Contact',
    available: 'Available',
    notAvailable: 'Not Available',
    viewAll: 'View All',
    filterBy: 'Filter By',
    sortBy: 'Sort By',
  },

  hi: {
    // Common
    appName: 'क्रॉपकनेक्ट AI',
    welcome: 'स्वागत है',
    login: 'लॉगिन',
    signup: 'साइन अप',
    logout: 'लॉगआउट',
    profile: 'प्रोफाइल',
    settings: 'सेटिंग्स',
    notifications: 'सूचनाएं',
    search: 'खोजें',
    cancel: 'रद्द करें',
    save: 'सहेजें',
    submit: 'जमा करें',
    loading: 'लोड हो रहा है...',
    error: 'त्रुटि',
    success: 'सफलता',

    // Navigation
    dashboard: 'डैशबोर्ड',
    feed: 'फीड',
    marketplace: 'बाज़ार',
    messages: 'संदेश',
    services: 'सेवाएं',
    aiAdvisor: 'AI सलाहकार',
    weather: 'मौसम',

    // Auth
    email: 'ईमेल',
    password: 'पासवर्ड',
    confirmPassword: 'पासवर्ड की पुष्टि',
    phoneNumber: 'फोन नंबर',
    forgotPassword: 'पासवर्ड भूल गए?',
    rememberMe: 'मुझे याद रखें',
    noAccount: 'खाता नहीं है?',
    haveAccount: 'पहले से खाता है?',
    selectRole: 'अपनी भूमिका चुनें',
    uploadAvatar: 'फोटो अपलोड करें',

    // Roles
    farmer: 'किसान',
    labor: 'मजदूर',
    doctor: 'डॉक्टर',
    shop: 'दुकानदार',
    transporter: 'वाहन चालक',

    // Services
    laborFinder: 'मजदूर खोजें',
    doctorConsultation: 'डॉक्टर परामर्श',
    fertilizerShops: 'खाद की दुकानें',
    transport: 'परिवहन',
    weatherForecast: 'मौसम का पूर्वानुमान',
    diseaseDetection: 'रोग पहचान',
    aiPricePrediction: 'AI मूल्य भविष्यवाणी',
    aiChatbot: 'AI चैटबॉट',
    marketAnalytics: 'बाजार विश्लेषण',
    shopOwner: 'दुकानदार सेवाएं',

    // Feed
    createPost: 'पोस्ट बनाएं',
    createReel: 'रील बनाएं',
    like: 'पसंद',
    comment: 'टिप्पणी',
    share: 'शेयर',
    viewComments: 'टिप्पणियां देखें',
    writeComment: 'टिप्पणी लिखें...',

    // Weather
    temperature: 'तापमान',
    humidity: 'नमी',
    rainfall: 'बारिश',
    wind: 'हवा',
    forecast: 'पूर्वानुमान',

    // Marketplace
    crops: 'फसलें',
    seeds: 'बीज',
    fertilizers: 'खाद',
    equipment: 'उपकरण',
    buyNow: 'अभी खरीदें',
    addToCart: 'कार्ट में डालें',

    // Misc
    location: 'स्थान',
    price: 'मूल्य',
    contact: 'संपर्क',
    available: 'उपलब्ध',
    notAvailable: 'उपलब्ध नहीं',
    viewAll: 'सभी देखें',
    filterBy: 'फ़िल्टर',
    sortBy: 'क्रमबद्ध करें',
  },

  mr: {
    // Common
    appName: 'क्रॉपकनेक्ट AI',
    welcome: 'स्वागत आहे',
    login: 'लॉगिन',
    signup: 'साइन अप',
    logout: 'लॉगआउट',
    profile: 'प्रोफाइल',
    settings: 'सेटिंग्ज',
    notifications: 'सूचना',
    search: 'शोधा',
    cancel: 'रद्द करा',
    save: 'जतन करा',
    submit: 'सबमिट करा',
    loading: 'लोड होत आहे...',
    error: 'त्रुटी',
    success: 'यश',

    // Navigation
    dashboard: 'डॅशबोर्ड',
    feed: 'फीड',
    marketplace: 'बाजार',
    messages: 'संदेश',
    services: 'सेवा',
    aiAdvisor: 'AI सल्लागार',
    weather: 'हवामान',

    // Auth
    email: 'ईमेल',
    password: 'पासवर्ड',
    confirmPassword: 'पासवर्ड पुष्टी करा',
    phoneNumber: 'फोन नंबर',
    forgotPassword: 'पासवर्ड विसरलात?',
    rememberMe: 'मला लक्षात ठेवा',
    noAccount: 'खाते नाही?',
    haveAccount: 'आधीच खाते आहे?',
    selectRole: 'तुमची भूमिका निवडा',
    uploadAvatar: 'फोटो अपलोड करा',

    // Roles
    farmer: 'शेतकरी',
    labor: 'मजूर',
    doctor: 'डॉक्टर',
    shop: 'दुकानदार',
    transporter: 'वाहनचालक',

    // Services
    laborFinder: 'मजूर शोधा',
    doctorConsultation: 'डॉक्टर सल्ला',
    fertilizerShops: 'खत दुकाने',
    transport: 'वाहतूक',
    weatherForecast: 'हवामान अंदाज',
    diseaseDetection: 'रोग ओळख',
    aiPricePrediction: 'AI किंमत अंदाज',
    aiChatbot: 'AI चॅटबॉट',
    marketAnalytics: 'बाजार विश्लेषण',
    shopOwner: 'दुकानदार सेवा',

    // Feed
    createPost: 'पोस्ट तयार करा',
    createReel: 'रील तयार करा',
    like: 'आवडले',
    comment: 'टिप्पणी',
    share: 'शेअर',
    viewComments: 'टिप्पण्या पहा',
    writeComment: 'टिप्पणी लिहा...',

    // Weather
    temperature: 'तापमान',
    humidity: 'आर्द्रता',
    rainfall: 'पाऊस',
    wind: 'वारा',
    forecast: 'अंदाज',

    // Marketplace
    crops: 'पिके',
    seeds: 'बियाणे',
    fertilizers: 'खते',
    equipment: 'उपकरणे',
    buyNow: 'आता खरेदी करा',
    addToCart: 'कार्टमध्ये जोडा',

    // Misc
    location: 'स्थान',
    price: 'किंमत',
    contact: 'संपर्क',
    available: 'उपलब्ध',
    notAvailable: 'उपलब्ध नाही',
    viewAll: 'सर्व पहा',
    filterBy: 'फिल्टर',
    sortBy: 'क्रमवारी',
  },
};
