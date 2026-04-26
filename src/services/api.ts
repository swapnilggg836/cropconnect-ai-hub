// API Service Layer for CropConnect AI
// Connects to Node.js + Express + MongoDB backend and ML services

// Backend API Configuration - can be overridden at runtime via localStorage
const getStoredUrl = (key: string, fallback: string) => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(key);
    if (stored) return stored;
  }
  return fallback;
};

export const API_CONFIG = {
  get BASE_URL() { return getStoredUrl('cropconnect_api_url', import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'); },
  get ML_URL() { return getStoredUrl('cropconnect_ml_url', import.meta.env.VITE_ML_API_URL || 'http://localhost:5001/api/ml'); },
  get ML_PYTHON_URL() { return getStoredUrl('cropconnect_ml_python_url', import.meta.env.VITE_ML_PYTHON_URL || 'http://localhost:5002/api/ml'); },
  WEATHER_API_KEY: import.meta.env.VITE_WEATHER_API_KEY || 'mock_key',
};

// Helper to set backend URL at runtime (e.g. from settings)
export const setBackendUrl = (url: string) => {
  localStorage.setItem('cropconnect_api_url', url);
};
export const getBackendUrl = () => API_CONFIG.BASE_URL;

// Get stored auth token
const getAuthToken = (): string | null => {
  return localStorage.getItem('cropconnect_token');
};

// Generic API response type
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  success: boolean;
}

// Generic fetch wrapper for API calls
export async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit,
  baseUrl: string = API_CONFIG.BASE_URL
): Promise<ApiResponse<T>> {
  try {
    const token = getAuthToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    };

    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    let data: any;
    try {
      data = await response.json();
    } catch {
      return { data: null, error: 'Invalid response from server', success: false };
    }

    if (!response.ok) {
      return {
        data: null,
        error: data.message || 'Request failed',
        success: false,
      };
    }

    return {
      data: data as T,
      error: null,
      success: true,
    };
  } catch (error) {
    console.warn('Backend unavailable, using mock data:', error);
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      success: false,
    };
  }
}

// Auth APIs
export const authApi = {
  login: async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, message: data.message };
      }

      return { success: true, user: data.user, token: data.token };
    } catch (error) {
      console.warn('Backend unavailable for login, using mock');
      return { success: true, user: mockUsers[0], token: 'mock_token_123' };
    }
  },

  signup: async (data: { email: string; password: string; role: string; name: string }) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        return { success: false, message: result.message };
      }

      return { success: true, user: result.user, token: result.token };
    } catch (error) {
      console.warn('Backend unavailable for signup, using mock');
      return { success: true, user: { ...mockUsers[0], ...data }, token: 'mock_token_123' };
    }
  },

  logout: async () => {
    localStorage.removeItem('cropconnect_token');
    localStorage.removeItem('cropconnect_user');
    return { success: true };
  },

  getProfile: async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_CONFIG.BASE_URL}/auth/profile`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      return { success: response.ok, user: data.user };
    } catch (error) {
      return { success: false, message: 'Network error' };
    }
  },

  updateProfile: async (profileData: object) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_CONFIG.BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();
      return { success: response.ok, user: data.user };
    } catch (error) {
      return { success: false, message: 'Network error' };
    }
  },
};

// User APIs
export const userApi = {
  getProfile: async (userId: string) => {
    return apiRequest(`/users/${userId}`);
  },

  followUser: async (userId: string) => {
    return apiRequest(`/users/${userId}/follow`, { method: 'POST' });
  },

  getFollowers: async (userId: string) => {
    return apiRequest(`/users/${userId}/followers`);
  },

  getFollowing: async (userId: string) => {
    return apiRequest(`/users/${userId}/following`);
  },

  searchUsers: async (query: string, role?: string) => {
    const params = new URLSearchParams({ q: query });
    if (role) params.append('role', role);
    return apiRequest(`/users/search/find?${params}`);
  },

  getRecommendedFarmers: async () => {
    return apiRequest('/users/recommended/farmers');
  },

  getUsersByRole: async (role: string) => {
    return apiRequest(`/users/role/${role}`);
  },
};

// Feed APIs
export const feedApi = {
  getPosts: async (page: number = 1) => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/posts?page=${page}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      return { success: true, data: data.posts, hasMore: data.posts?.length >= 10 };
    } catch (error) {
      console.warn('Backend unavailable for posts, using mock');
      return { success: true, data: mockPosts, hasMore: page < 3 };
    }
  },

  createPost: async (postData: { content: string; imageUrl?: string; videoUrl?: string; location?: string; tags?: string[] }) => {
    return apiRequest('/posts', {
      method: 'POST',
      body: JSON.stringify(postData),
    });
  },

  likePost: async (postId: string) => {
    return apiRequest(`/posts/${postId}/like`, { method: 'PUT' });
  },

  commentOnPost: async (postId: string, text: string) => {
    return apiRequest(`/posts/${postId}/comment`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  deletePost: async (postId: string) => {
    return apiRequest(`/posts/${postId}`, { method: 'DELETE' });
  },
};

// Universal Posts (Post Anything Marketplace)
export const universalPostsApi = {
  getPosts: async (filters?: {
    category?: string;
    postType?: string;
    state?: string;
    city?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number
  }) => {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.postType) params.append('postType', filters.postType);
    if (filters?.state) params.append('state', filters.state);
    if (filters?.city) params.append('city', filters.city);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.minPrice) params.append('minPrice', String(filters.minPrice));
    if (filters?.maxPrice) params.append('maxPrice', String(filters.maxPrice));
    if (filters?.page) params.append('page', String(filters.page));

    return apiRequest(`/universal-posts?${params}`);
  },

  getPost: async (postId: string) => {
    return apiRequest(`/universal-posts/${postId}`);
  },

  createPost: async (postData: object) => {
    return apiRequest('/universal-posts', {
      method: 'POST',
      body: JSON.stringify(postData),
    });
  },

  updatePost: async (postId: string, postData: object) => {
    return apiRequest(`/universal-posts/${postId}`, {
      method: 'PUT',
      body: JSON.stringify(postData),
    });
  },

  deletePost: async (postId: string) => {
    return apiRequest(`/universal-posts/${postId}`, { method: 'DELETE' });
  },

  savePost: async (postId: string) => {
    return apiRequest(`/universal-posts/${postId}/save`, { method: 'POST' });
  },

  sendDealRequest: async (postId: string, message: string) => {
    return apiRequest(`/universal-posts/${postId}/deal-request`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  getMyPosts: async () => {
    return apiRequest('/universal-posts/user/my-posts');
  },

  getSavedPosts: async () => {
    return apiRequest('/universal-posts/user/saved');
  },
};

// Products/Marketplace APIs
export const productsApi = {
  getProducts: async (filters?: { category?: string; state?: string; city?: string; search?: string; page?: number }) => {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.state) params.append('state', filters.state);
    if (filters?.city) params.append('city', filters.city);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.page) params.append('page', String(filters.page));

    return apiRequest(`/products?${params}`);
  },

  getProduct: async (productId: string) => {
    return apiRequest(`/products/${productId}`);
  },

  createProduct: async (productData: object) => {
    return apiRequest('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  updateProduct: async (productId: string, productData: object) => {
    return apiRequest(`/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  deleteProduct: async (productId: string) => {
    return apiRequest(`/products/${productId}`, { method: 'DELETE' });
  },

  expressInterest: async (productId: string) => {
    return apiRequest(`/products/${productId}/interest`, { method: 'POST' });
  },

  getMyProducts: async () => {
    return apiRequest('/products/user/my-products');
  },

  getCategories: async () => {
    return apiRequest('/products/meta/categories');
  },
};

// Chat APIs
export const chatApi = {
  getChats: async () => {
    return apiRequest('/chat');
  },

  startChat: async (userId: string) => {
    return apiRequest(`/chat/start/${userId}`, { method: 'POST' });
  },

  getMessages: async (chatId: string, page: number = 1) => {
    return apiRequest(`/chat/${chatId}/messages?page=${page}`);
  },

  sendMessage: async (chatId: string, content: string, messageType: string = 'text') => {
    return apiRequest(`/chat/${chatId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, messageType }),
    });
  },

  getUnreadCount: async () => {
    return apiRequest('/chat/unread/count');
  },
};

// Bookings APIs
export const bookingsApi = {
  getBookings: async (type?: string, status?: string) => {
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (status) params.append('status', status);
    return apiRequest(`/bookings?${params}`);
  },

  getBooking: async (bookingId: string) => {
    return apiRequest(`/bookings/${bookingId}`);
  },

  createTransportBooking: async (bookingData: object) => {
    return apiRequest('/bookings/transport', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
  },

  createDoctorBooking: async (bookingData: object) => {
    return apiRequest('/bookings/doctor', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
  },

  createLaborBooking: async (bookingData: object) => {
    return apiRequest('/bookings/labor', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
  },

  cancelBooking: async (bookingId: string, reason?: string) => {
    return apiRequest(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  reviewBooking: async (bookingId: string, rating: number, review: string) => {
    return apiRequest(`/bookings/${bookingId}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating, review }),
    });
  },
};

// Notifications APIs
export const notificationsApi = {
  getNotifications: async (page: number = 1, unreadOnly: boolean = false) => {
    return apiRequest(`/notifications?page=${page}&unreadOnly=${unreadOnly}`);
  },

  markAsRead: async (notificationId: string) => {
    return apiRequest(`/notifications/${notificationId}/read`, { method: 'PUT' });
  },

  markAllAsRead: async () => {
    return apiRequest('/notifications/read-all', { method: 'PUT' });
  },

  getUnreadCount: async () => {
    return apiRequest('/notifications/unread-count');
  },
};

// Labor Profile APIs
export const laborApi = {
  getProfiles: async (filters?: { skill?: string; location?: string; available?: boolean; minWage?: number; maxWage?: number }) => {
    const params = new URLSearchParams();
    if (filters?.skill) params.append('skill', filters.skill);
    if (filters?.location) params.append('location', filters.location);
    if (filters?.available !== undefined) params.append('available', String(filters.available));
    if (filters?.minWage) params.append('minWage', String(filters.minWage));
    if (filters?.maxWage) params.append('maxWage', String(filters.maxWage));
    return apiRequest(`/labor-profiles?${params}`);
  },

  getProfile: async (profileId: string) => {
    return apiRequest(`/labor-profiles/${profileId}`);
  },

  createProfile: async (profileData: object) => {
    return apiRequest('/labor-profiles', {
      method: 'POST',
      body: JSON.stringify(profileData),
    });
  },

  updateProfile: async (profileId: string, profileData: object) => {
    return apiRequest(`/labor-profiles/${profileId}`, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  updateAvailability: async (profileId: string, isAvailable: boolean) => {
    return apiRequest(`/labor-profiles/${profileId}/availability`, {
      method: 'PUT',
      body: JSON.stringify({ isAvailable }),
    });
  },

  sendHireRequest: async (profileId: string, jobDetails: object) => {
    return apiRequest(`/labor-profiles/${profileId}/hire`, {
      method: 'POST',
      body: JSON.stringify(jobDetails),
    });
  },

  getMyJobs: async () => {
    return apiRequest('/labor-profiles/my-jobs');
  },

  updateJobStatus: async (jobId: string, status: string) => {
    return apiRequest(`/labor-profiles/jobs/${jobId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },
};

// Transporter APIs
export const transporterApi = {
  getProfiles: async (filters?: { vehicleType?: string; location?: string; available?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.vehicleType) params.append('vehicleType', filters.vehicleType);
    if (filters?.location) params.append('location', filters.location);
    if (filters?.available !== undefined) params.append('available', String(filters.available));
    return apiRequest(`/transporters?${params}`);
  },

  getProfile: async (profileId: string) => {
    return apiRequest(`/transporters/${profileId}`);
  },

  createProfile: async (profileData: object) => {
    return apiRequest('/transporters', {
      method: 'POST',
      body: JSON.stringify(profileData),
    });
  },

  updateProfile: async (profileId: string, profileData: object) => {
    return apiRequest(`/transporters/${profileId}`, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  updateOnlineStatus: async (profileId: string, isOnline: boolean) => {
    return apiRequest(`/transporters/${profileId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ isOnline }),
    });
  },

  bookTrip: async (profileId: string, tripDetails: object) => {
    return apiRequest(`/transporters/${profileId}/book`, {
      method: 'POST',
      body: JSON.stringify(tripDetails),
    });
  },

  calculateFare: async (profileId: string, distance: number) => {
    return apiRequest(`/transporters/${profileId}/fare?distance=${distance}`);
  },

  getMyTrips: async () => {
    return apiRequest('/transporters/my-trips');
  },

  updateTripStatus: async (tripId: string, status: string, otp?: string) => {
    return apiRequest(`/transporters/trips/${tripId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, otp }),
    });
  },
};

// Shop Profile APIs
export const shopApi = {
  getShops: async (filters?: { type?: string; location?: string; isVerified?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.location) params.append('location', filters.location);
    if (filters?.isVerified !== undefined) params.append('isVerified', String(filters.isVerified));
    return apiRequest(`/shop-profiles?${params}`);
  },

  getShop: async (shopId: string) => {
    return apiRequest(`/shop-profiles/${shopId}`);
  },

  createShop: async (shopData: object) => {
    return apiRequest('/shop-profiles', {
      method: 'POST',
      body: JSON.stringify(shopData),
    });
  },

  updateShop: async (shopId: string, shopData: object) => {
    return apiRequest(`/shop-profiles/${shopId}`, {
      method: 'PUT',
      body: JSON.stringify(shopData),
    });
  },

  getProducts: async (shopId: string) => {
    return apiRequest(`/shop-profiles/${shopId}/products`);
  },

  addProduct: async (shopId: string, productData: object) => {
    return apiRequest(`/shop-profiles/${shopId}/products`, {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  updateProduct: async (shopId: string, productId: string, productData: object) => {
    return apiRequest(`/shop-profiles/${shopId}/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  getOrders: async (shopId: string) => {
    return apiRequest(`/shop-profiles/${shopId}/orders`);
  },

  updateOrderStatus: async (shopId: string, orderId: string, status: string) => {
    return apiRequest(`/shop-profiles/${shopId}/orders/${orderId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  placeOrder: async (shopId: string, orderData: object) => {
    return apiRequest(`/shop-profiles/${shopId}/order`, {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  },
};

// ML/AI APIs - Now uses Python ML Backend
export const aiApi = {
  // Disease Detection - Python TensorFlow
  detectDisease: async (imageFile: File, cropName?: string) => {
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      if (cropName) formData.append('crop_name', cropName);

      // Try Python ML service first
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/disease/detect`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        return await response.json();
      }
      throw new Error('Python ML service unavailable');
    } catch (error) {
      // Fallback to Node.js ML service
      try {
        const formData = new FormData();
        formData.append('image', imageFile);
        if (cropName) formData.append('crop_name', cropName);
        const response = await fetch(`${API_CONFIG.ML_URL}/disease/detect`, {
          method: 'POST',
          body: formData,
        });
        if (response.ok) {
          return await response.json();
        }
      } catch { }

      console.warn('ML service unavailable, using mock');
      await new Promise(resolve => setTimeout(resolve, 2000));
      return {
        success: true,
        disease: 'Leaf Blight',
        diseaseHindi: 'पत्ती झुलसा',
        confidence: 0.89,
        severity: 'medium',
        treatments: [
          'Apply copper-based fungicide (2g/L water)',
          'Remove and destroy infected leaves',
          'Improve air circulation between plants'
        ],
        preventiveMeasures: [
          'Use disease-free seeds',
          'Crop rotation with non-host crops',
          'Proper spacing between plants'
        ],
        recommendedPesticides: [
          { name: 'Mancozeb', dosage: '2.5g/L', application: 'Foliar spray' },
          { name: 'Copper Oxychloride', dosage: '3g/L', application: 'Foliar spray' }
        ],
        estimatedRecoveryDays: 14
      };
    }
  },

  getDiseaseDatabase: async () => {
    return apiRequest('/disease/database', {}, API_CONFIG.ML_URL);
  },

  getDiseaseInfo: async (diseaseKey: string) => {
    return apiRequest(`/disease/info/${diseaseKey}`, {}, API_CONFIG.ML_URL);
  },

  // Market Analysis
  getMarketPrices: async (crop?: string, state?: string) => {
    const params = new URLSearchParams();
    if (crop) params.append('crop', crop);
    if (state) params.append('state', state);

    try {
      const response = await fetch(`${API_CONFIG.ML_URL}/market/prices?${params}`);
      return await response.json();
    } catch (error) {
      console.warn('ML service unavailable, using mock');
      return { success: true, prices: mockMarketPrices };
    }
  },

  getMarketTrends: async (period: string = '7d') => {
    return apiRequest(`/market/trends?period=${period}`, {}, API_CONFIG.ML_URL);
  },

  getMandiPrices: async (mandiName: string) => {
    return apiRequest(`/market/mandi/${mandiName}`, {}, API_CONFIG.ML_URL);
  },

  getBestPrice: async (crop: string) => {
    return apiRequest(`/market/best-price/${crop}`, {}, API_CONFIG.ML_URL);
  },

  // Commodity ML Prediction APIs
  getCommodityList: async () => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/list`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false, commodities: [] };
    }
  },

  getCommodityCurrent: async (commodity: string) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/current/${commodity}`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false };
    }
  },

  getCommodityForecast: async (commodity: string, months: number = 6) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/forecast/${commodity}?months=${months}`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false };
    }
  },

  getCommodityWinners: async (count: number = 5) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/winners?count=${count}`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false, winners: [] };
    }
  },

  getCommodityLosers: async (count: number = 5) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/losers?count=${count}`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false, losers: [] };
    }
  },

  getAllCurrentPrices: async () => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/all-current-prices`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false, prices: [] };
    }
  },

  searchMarkets: async (query: string, limit: number = 50) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/search-markets?q=${encodeURIComponent(query)}&limit=${limit}`);
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false, data: [] };
    }
  },

  predictMarketPrice: async (data: object) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/predict-market`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (response.ok) return await response.json();
      throw new Error('Service unavailable');
    } catch {
      return { success: false };
    }
  },

  // Price Prediction - Python PyTorch LSTM
  predictPrice: async (crop: string, location?: string, days?: number) => {
    try {
      // Try Python ML service first
      const response = await fetch(`${API_CONFIG.ML_PYTHON_URL}/price/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop, location, days }),
      });

      if (response.ok) {
        return await response.json();
      }
      throw new Error('Python ML service unavailable');
    } catch (error) {
      // Fallback to Node.js ML service
      try {
        const response = await fetch(`${API_CONFIG.ML_URL}/price/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ crop, location, days }),
        });
        if (response.ok) {
          return await response.json();
        }
      } catch { }

      console.warn('ML service unavailable, using mock');
      await new Promise(resolve => setTimeout(resolve, 1500));
      return {
        success: true,
        crop,
        currentPrice: 2500,
        predictions: [
          { day: 1, date: '2024-01-01', price: 2520, confidence: 0.92 },
          { day: 2, date: '2024-01-02', price: 2550, confidence: 0.88 },
          { day: 3, date: '2024-01-03', price: 2600, confidence: 0.85 },
        ],
        trend: 'up',
        recommendation: 'Hold your produce - prices expected to rise'
      };
    }
  },

  getBestTimeToSell: async (crop: string, months?: number) => {
    return apiRequest(`/price/best-time/${crop}?months=${months || 6}`, {}, API_CONFIG.ML_URL);
  },

  getPriceHistory: async (crop: string, days?: number) => {
    return apiRequest(`/price/history/${crop}?days=${days || 30}`, {}, API_CONFIG.ML_URL);
  },

  // Weather APIs - Live OpenWeatherMap via backend
  getCurrentWeather: async (location?: string, lat?: number, lon?: number) => {
    const params = new URLSearchParams();
    if (location) params.append('location', location);
    if (lat) params.append('lat', String(lat));
    if (lon) params.append('lon', String(lon));

    const response = await fetch(`${API_CONFIG.BASE_URL}/weather/current?${params}`);
    if (!response.ok) throw new Error('Weather fetch failed');
    return await response.json();
  },

  getWeatherForecast: async (location?: string, days?: number) => {
    const params = new URLSearchParams();
    if (location) params.append('location', location);
    if (days) params.append('days', String(days));

    const response = await fetch(`${API_CONFIG.BASE_URL}/weather/forecast?${params}`);
    if (!response.ok) throw new Error('Forecast fetch failed');
    return await response.json();
  },

  getWeatherAdvisory: async (location?: string, crop?: string) => {
    const params = new URLSearchParams();
    if (location) params.append('location', location);
    if (crop) params.append('crop', crop);

    const response = await fetch(`${API_CONFIG.BASE_URL}/weather/advisory?${params}`);
    if (!response.ok) throw new Error('Advisory fetch failed');
    return await response.json();
  },

  getRainPrediction: async (location?: string) => {
    return apiRequest(`/weather/rain-prediction?location=${location || ''}`, {}, API_CONFIG.ML_URL);
  },

  // Recommendations
  getCropRecommendations: async (data: { soilType: string; location: string; waterAvailability: string }) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_URL}/recommendations/crops`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      return await response.json();
    } catch (error) {
      console.warn('ML service unavailable');
      return { success: false, message: 'Service unavailable' };
    }
  },

  getFertilizerRecommendations: async (crop: string, soilType?: string, stage?: string) => {
    const params = new URLSearchParams({ crop });
    if (soilType) params.append('soilType', soilType);
    if (stage) params.append('stage', stage);

    return apiRequest(`/recommendations/fertilizers/${crop}?${params}`, {}, API_CONFIG.ML_URL);
  },

  getNearbyRecommendations: async (data: { userId: string; location: string; interests?: string[]; radius?: number }) => {
    try {
      const response = await fetch(`${API_CONFIG.ML_URL}/recommendations/nearby`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      return await response.json();
    } catch (error) {
      console.warn('ML service unavailable');
      return { success: false, message: 'Service unavailable' };
    }
  },

  getFeedRecommendations: async (userId: string, page?: number) => {
    return apiRequest(`/recommendations/feed/${userId}?page=${page || 1}`, {}, API_CONFIG.ML_URL);
  },

  // AI Chat - RAG-enabled with role awareness
  chat: async (message: string, history?: Array<{ role: string; content: string }>) => {
    try {
      // Get user info from localStorage for role-aware RAG
      const userStr = localStorage.getItem('cropconnect_user');
      const user = userStr ? JSON.parse(userStr) : null;

      const response = await fetch(`${API_CONFIG.BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: history || [],
          userId: user?._id || user?.id || null,
          userRole: user?.role || 'farmer'
        }),
      });

      if (response.ok) {
        return await response.json();
      }
      throw new Error('Backend unavailable');
    } catch (error) {
      console.warn('AI chat backend unavailable, returning fallback');
      return {
        success: true,
        response: `🌾 I'm your CropConnect AI assistant. The server is currently unavailable, but I can help once reconnected.\n\nYour question: "${message}"\n\nPlease try again in a moment.`,
        metadata: { intent: 'unknown', dataSource: 'fallback' }
      };
    }
  },

  // Get role-aware suggestions
  getSuggestions: async (role?: string) => {
    try {
      const userStr = localStorage.getItem('cropconnect_user');
      const user = userStr ? JSON.parse(userStr) : null;
      const userRole = role || user?.role || 'farmer';

      const response = await fetch(`${API_CONFIG.BASE_URL}/ai/suggestions?role=${userRole}`);
      if (response.ok) {
        return await response.json();
      }
      throw new Error('Backend unavailable');
    } catch {
      return { success: false, suggestions: [] };
    }
  },
};

// Services APIs (legacy, kept for compatibility)
export const servicesApi = {
  getLaborers: async (filters?: { skill?: string; location?: string; available?: boolean }) => {
    return laborApi.getProfiles(filters);
  },

  getDoctors: async (filters?: { specialization?: string; location?: string; available?: boolean }) => {
    const params = new URLSearchParams();
    if (filters?.specialization) params.append('specialization', filters.specialization);
    if (filters?.location) params.append('location', filters.location);
    if (filters?.available !== undefined) params.append('available', String(filters.available));

    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/doctors?${params}`);
      const data = await response.json();
      return { success: response.ok, data: data.doctors };
    } catch (error) {
      return { success: true, data: mockDoctors };
    }
  },

  getShops: async (filters?: { type?: string; location?: string; isOpen?: boolean }) => {
    return shopApi.getShops(filters);
  },

  getTransport: async (filters?: { vehicleType?: string; location?: string; available?: boolean }) => {
    return transporterApi.getProfiles(filters);
  },
};

// Weather APIs (legacy)
export const weatherApi = {
  getCurrent: async (lat: number, lon: number) => {
    return aiApi.getCurrentWeather(undefined, lat, lon);
  },

  getForecast: async (lat: number, lon: number, days: number = 7) => {
    return aiApi.getWeatherForecast(undefined, days);
  },
};

// Mock Data
export const mockUsers = [
  {
    id: '1',
    name: 'राजेश पाटील',
    email: 'rajesh@example.com',
    role: 'farmer',
    avatar: null,
    phone: '+91 98765 43210',
    location: 'Pune, Maharashtra',
  },
];

export const mockPosts: Array<{
  id: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  type: 'image' | 'video';
  content: string;
  mediaUrl: string;
  likes: number;
  comments: number;
  shares: number;
  location: string;
  createdAt: string;
  isLiked: boolean;
}> = [
    {
      id: '1',
      userId: '1',
      userName: 'राजेश पाटील',
      userAvatar: null,
      type: 'image',
      content: 'आज की फसल बहुत अच्छी है! 🌾',
      mediaUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800',
      likes: 245,
      comments: 32,
      shares: 12,
      location: 'Pune, Maharashtra',
      createdAt: new Date().toISOString(),
      isLiked: false,
    },
    {
      id: '2',
      userId: '2',
      userName: 'सुनीता देशमुख',
      userAvatar: null,
      type: 'image',
      content: 'गेहूं की बुवाई का सही समय!',
      mediaUrl: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=800',
      likes: 189,
      comments: 45,
      shares: 8,
      location: 'Nashik, Maharashtra',
      createdAt: new Date().toISOString(),
      isLiked: true,
    },
    {
      id: '3',
      userId: '3',
      userName: 'अमित शर्मा',
      userAvatar: null,
      type: 'video',
      content: 'नई ड्रिप इरिगेशन सिस्टम लगाई है',
      mediaUrl: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
      likes: 567,
      comments: 89,
      shares: 34,
      location: 'Nagpur, Maharashtra',
      createdAt: new Date().toISOString(),
      isLiked: false,
    },
  ];

export const mockLaborers = [
  {
    id: '1',
    name: 'रामू काका',
    skills: ['Harvesting', 'Plowing', 'Irrigation'],
    experience: '15 years',
    rating: 4.8,
    dailyRate: 500,
    available: true,
    location: 'Pune, Maharashtra',
    phone: '+91 98765 43210',
  },
  {
    id: '2',
    name: 'सीताबाई',
    skills: ['Weeding', 'Harvesting', 'Transplanting'],
    experience: '10 years',
    rating: 4.5,
    dailyRate: 450,
    available: true,
    location: 'Nashik, Maharashtra',
    phone: '+91 98765 43211',
  },
];

export const mockDoctors = [
  {
    id: '1',
    name: 'Dr. आनंद कुलकर्णी',
    specialty: 'Crop Diseases',
    experience: '12 years',
    rating: 4.9,
    consultationFee: 300,
    available: true,
    location: 'Pune, Maharashtra',
    languages: ['Marathi', 'Hindi', 'English'],
  },
  {
    id: '2',
    name: 'Dr. प्रिया जोशी',
    specialty: 'Soil Health',
    experience: '8 years',
    rating: 4.7,
    consultationFee: 250,
    available: true,
    location: 'Nashik, Maharashtra',
    languages: ['Marathi', 'Hindi'],
  },
];

export const mockShops = [
  {
    id: '1',
    name: 'किसान खाद भंडार',
    type: 'Fertilizer',
    rating: 4.6,
    products: ['Urea', 'DAP', 'NPK', 'Organic Manure'],
    location: 'Pune, Maharashtra',
    phone: '+91 98765 43213',
    isOpen: true,
  },
  {
    id: '2',
    name: 'बीज केंद्र',
    type: 'Seeds',
    rating: 4.8,
    products: ['Wheat', 'Rice', 'Cotton', 'Soybean'],
    location: 'Nashik, Maharashtra',
    phone: '+91 98765 43214',
    isOpen: true,
  },
];

export const mockTransport = [
  {
    id: '1',
    name: 'श्री गणेश ट्रांसपोर्ट',
    vehicleType: 'Truck',
    capacity: '10 Tons',
    ratePerKm: 25,
    available: true,
    location: 'Pune, Maharashtra',
    phone: '+91 98765 43215',
  },
  {
    id: '2',
    name: 'किसान वाहतूक सेवा',
    vehicleType: 'Tractor Trolley',
    capacity: '3 Tons',
    ratePerKm: 15,
    available: true,
    location: 'Satara, Maharashtra',
    phone: '+91 98765 43216',
  },
];

export const mockWeather = {
  temperature: 28,
  humidity: 65,
  condition: 'Partly Cloudy',
  windSpeed: 12,
  rainfall: 0,
  uvIndex: 6,
  sunrise: '06:15',
  sunset: '18:45',
};

export const mockForecast = [
  { day: 'Mon', temp: 28, condition: 'sunny', rainfall: 0 },
  { day: 'Tue', temp: 30, condition: 'sunny', rainfall: 0 },
  { day: 'Wed', temp: 27, condition: 'cloudy', rainfall: 20 },
  { day: 'Thu', temp: 25, condition: 'rainy', rainfall: 80 },
  { day: 'Fri', temp: 26, condition: 'cloudy', rainfall: 30 },
  { day: 'Sat', temp: 29, condition: 'sunny', rainfall: 0 },
  { day: 'Sun', temp: 31, condition: 'sunny', rainfall: 0 },
];

export const mockMarketPrices = [
  { crop: 'Wheat', price: 2200, unit: 'quintal', change: +50, trend: 'up' },
  { crop: 'Rice', price: 2800, unit: 'quintal', change: -30, trend: 'down' },
  { crop: 'Cotton', price: 6500, unit: 'quintal', change: +120, trend: 'up' },
  { crop: 'Soybean', price: 4200, unit: 'quintal', change: +80, trend: 'up' },
  { crop: 'Sugarcane', price: 315, unit: 'quintal', change: 0, trend: 'stable' },
];
