// Admin API Service for CropConnect AI Admin Panel
import { API_CONFIG } from './api';

const getAdminToken = (): string | null => localStorage.getItem('cropconnect_admin_token');

async function adminRequest<T>(endpoint: string, options?: RequestInit): Promise<{ data: T | null; success: boolean; error: string | null }> {
    try {
        const token = getAdminToken();
        const response = await fetch(`${API_CONFIG.BASE_URL}/admin${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` }),
                ...options?.headers,
            },
        });
        const data = await response.json();
        if (!response.ok) return { data: null, success: false, error: data.message || 'Request failed' };
        return { data: data as T, success: true, error: null };
    } catch {
        return { data: null, success: false, error: 'Network error' };
    }
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

export const mockStats = {
    totalUsers: 12847,
    totalFarmers: 8420,
    totalLabor: 2310,
    totalDoctors: 540,
    totalShopOwners: 890,
    totalTransporters: 687,
    totalCrops: 3241,
    totalOrders: 18920,
    totalRevenue: 4820000,
    activeUsers: 9832,
    inactiveUsers: 3015,
    newUsersToday: 142,
    pendingApprovals: 38,
    fraudAlerts: 5,
};

export const mockUsers = [
    { id: 'u1', name: 'Ramesh Kumar', email: 'ramesh@farm.com', role: 'farmer', status: 'active', location: 'Punjab', joinDate: '2024-01-15', lastActive: '2024-02-18', phone: '+91 98765 43210' },
    { id: 'u2', name: 'Suresh Labor', email: 'suresh@labor.com', role: 'labor', status: 'active', location: 'UP', joinDate: '2024-02-01', lastActive: '2024-02-17', phone: '+91 87654 32109' },
    { id: 'u3', name: 'Dr. Priya Sharma', email: 'priya@doctor.com', role: 'doctor', status: 'pending', location: 'Maharashtra', joinDate: '2024-02-10', lastActive: '2024-02-16', phone: '+91 76543 21098' },
    { id: 'u4', name: 'Mohan Shop', email: 'mohan@shop.com', role: 'shop', status: 'blocked', location: 'Gujarat', joinDate: '2023-12-20', lastActive: '2024-01-30', phone: '+91 65432 10987' },
    { id: 'u5', name: 'Ravi Transport', email: 'ravi@transport.com', role: 'transporter', status: 'active', location: 'Rajasthan', joinDate: '2024-01-05', lastActive: '2024-02-18', phone: '+91 54321 09876' },
    { id: 'u6', name: 'Anita Farmer', email: 'anita@farm.com', role: 'farmer', status: 'active', location: 'Haryana', joinDate: '2024-01-20', lastActive: '2024-02-15', phone: '+91 43210 98765' },
    { id: 'u7', name: 'Vijay Labor', email: 'vijay@labor.com', role: 'labor', status: 'pending', location: 'Bihar', joinDate: '2024-02-12', lastActive: '2024-02-12', phone: '+91 32109 87654' },
    { id: 'u8', name: 'Dr. Amit Patel', email: 'amit@doctor.com', role: 'doctor', status: 'active', location: 'Gujarat', joinDate: '2023-11-15', lastActive: '2024-02-18', phone: '+91 21098 76543' },
];

export const mockCrops = [
    { id: 'c1', name: 'Wheat', category: 'Grain', farmer: 'Ramesh Kumar', price: 2200, quantity: '500 kg', status: 'approved', featured: true, image: '🌾', location: 'Punjab', listedDate: '2024-02-10' },
    { id: 'c2', name: 'Rice', category: 'Grain', farmer: 'Anita Farmer', price: 1800, quantity: '300 kg', status: 'pending', featured: false, image: '🍚', location: 'Haryana', listedDate: '2024-02-15' },
    { id: 'c3', name: 'Tomato', category: 'Vegetable', farmer: 'Suresh Kumar', price: 45, quantity: '200 kg', status: 'approved', featured: true, image: '🍅', location: 'Maharashtra', listedDate: '2024-02-12' },
    { id: 'c4', name: 'Cotton', category: 'Cash Crop', farmer: 'Mohan Patel', price: 6500, quantity: '100 kg', status: 'approved', featured: false, image: '🌿', location: 'Gujarat', listedDate: '2024-02-08' },
    { id: 'c5', name: 'Sugarcane', category: 'Cash Crop', farmer: 'Ravi Singh', price: 350, quantity: '1000 kg', status: 'pending', featured: false, image: '🎋', location: 'UP', listedDate: '2024-02-16' },
];

export const mockMarketPrices = [
    { id: 'mp1', commodity: 'Wheat', market: 'Delhi APMC', price: 2250, change: +45, changePercent: +2.04, unit: 'per quintal', date: '2024-02-18' },
    { id: 'mp2', commodity: 'Rice', market: 'Mumbai APMC', price: 1920, change: -30, changePercent: -1.54, unit: 'per quintal', date: '2024-02-18' },
    { id: 'mp3', commodity: 'Tomato', market: 'Pune APMC', price: 52, change: +8, changePercent: +18.18, unit: 'per kg', date: '2024-02-18' },
    { id: 'mp4', commodity: 'Onion', market: 'Nashik APMC', price: 28, change: -5, changePercent: -15.15, unit: 'per kg', date: '2024-02-18' },
    { id: 'mp5', commodity: 'Cotton', market: 'Ahmedabad APMC', price: 6800, change: +120, changePercent: +1.80, unit: 'per quintal', date: '2024-02-18' },
    { id: 'mp6', commodity: 'Soybean', market: 'Indore APMC', price: 4200, change: -80, changePercent: -1.87, unit: 'per quintal', date: '2024-02-18' },
];

export const mockOrders = [
    { id: 'o1', orderNo: 'ORD-2024-001', buyer: 'Ramesh Kumar', seller: 'Anita Farmer', item: 'Wheat 500kg', amount: 11000, status: 'completed', paymentStatus: 'paid', type: 'crop', date: '2024-02-15' },
    { id: 'o2', orderNo: 'ORD-2024-002', buyer: 'Mohan Patel', seller: 'Ravi Transport', item: 'Transport Booking', amount: 3500, status: 'pending', paymentStatus: 'pending', type: 'transport', date: '2024-02-17' },
    { id: 'o3', orderNo: 'ORD-2024-003', buyer: 'Vijay Singh', seller: 'Dr. Priya Sharma', item: 'Doctor Consultation', amount: 500, status: 'confirmed', paymentStatus: 'paid', type: 'doctor', date: '2024-02-18' },
    { id: 'o4', orderNo: 'ORD-2024-004', buyer: 'Suresh Kumar', seller: 'Mohan Shop', item: 'Fertilizer 50kg', amount: 2200, status: 'cancelled', paymentStatus: 'refunded', type: 'shop', date: '2024-02-16' },
    { id: 'o5', orderNo: 'ORD-2024-005', buyer: 'Anita Devi', seller: 'Vijay Labor', item: 'Labor Booking 3 days', amount: 1800, status: 'in_progress', paymentStatus: 'paid', type: 'labor', date: '2024-02-18' },
];

export const mockFeedback = [
    { id: 'f1', user: 'Ramesh Kumar', target: 'Ravi Transport', rating: 5, comment: 'Excellent service! Very punctual and professional.', sentiment: 'positive', date: '2024-02-15', spam: false },
    { id: 'f2', user: 'Anita Farmer', target: 'Dr. Priya Sharma', rating: 4, comment: 'Good consultation, helpful advice for crop disease.', sentiment: 'positive', date: '2024-02-16', spam: false },
    { id: 'f3', user: 'Unknown User', target: 'Mohan Shop', rating: 1, comment: 'BUY NOW CLICK HERE FREE MONEY!!!', sentiment: 'negative', date: '2024-02-17', spam: true },
    { id: 'f4', user: 'Vijay Singh', target: 'Anita Farmer', rating: 3, comment: 'Wheat quality was okay but delivery was delayed.', sentiment: 'neutral', date: '2024-02-18', spam: false },
];

export const mockChatLogs = [
    { id: 'cl1', user: 'Ramesh Kumar', query: 'What is the best fertilizer for wheat?', response: 'For wheat, NPK 20-20-0 is recommended...', timestamp: '2024-02-18 10:30', flagged: false },
    { id: 'cl2', user: 'Anita Devi', query: 'How to treat leaf blight disease?', response: 'Apply copper-based fungicide...', timestamp: '2024-02-18 11:15', flagged: false },
    { id: 'cl3', user: 'Unknown', query: 'How to hack the system?', response: 'I cannot help with that request.', timestamp: '2024-02-18 12:00', flagged: true },
];

export const mockDiseases = [
    { id: 'd1', name: 'Leaf Blight', crop: 'Wheat', severity: 'high', treatment: 'Apply copper fungicide', doctorRec: 'Dr. Priya Sharma', image: '🍂', cases: 234 },
    { id: 'd2', name: 'Powdery Mildew', crop: 'Tomato', severity: 'medium', treatment: 'Use sulfur-based spray', doctorRec: 'Dr. Amit Patel', image: '🌫️', cases: 156 },
    { id: 'd3', name: 'Root Rot', crop: 'Rice', severity: 'high', treatment: 'Improve drainage, apply fungicide', doctorRec: 'Dr. Priya Sharma', image: '🌱', cases: 89 },
];

export const mockActivityLogs = [
    { id: 'al1', action: 'User Blocked', target: 'Mohan Shop (u4)', admin: 'Super Admin', timestamp: '2024-02-18 14:30', ip: '192.168.1.1' },
    { id: 'al2', action: 'Crop Approved', target: 'Wheat listing (c1)', admin: 'Super Admin', timestamp: '2024-02-18 13:15', ip: '192.168.1.1' },
    { id: 'al3', action: 'Price Updated', target: 'Wheat - Delhi APMC', admin: 'Super Admin', timestamp: '2024-02-18 12:00', ip: '192.168.1.1' },
    { id: 'al4', action: 'Notification Sent', target: 'All Farmers', admin: 'Super Admin', timestamp: '2024-02-18 10:45', ip: '192.168.1.1' },
];

export const mockNotificationHistory = [
    { id: 'n1', title: 'Wheat Price Alert', message: 'Wheat prices up 5% in Delhi APMC', target: 'All Farmers', sentAt: '2024-02-18 10:00', type: 'price' },
    { id: 'n2', title: 'Weather Warning', message: 'Heavy rain expected in Punjab next 48 hours', target: 'All Users', sentAt: '2024-02-17 18:00', type: 'weather' },
    { id: 'n3', title: 'System Maintenance', message: 'Scheduled maintenance on Feb 20, 2-4 AM', target: 'All Users', sentAt: '2024-02-16 09:00', type: 'system' },
];

export const mockMonthlyGrowth = [
    { month: 'Sep', users: 6200, orders: 8400, revenue: 2100000 },
    { month: 'Oct', users: 7100, orders: 10200, revenue: 2600000 },
    { month: 'Nov', users: 8300, orders: 12800, revenue: 3100000 },
    { month: 'Dec', users: 9500, orders: 14600, revenue: 3600000 },
    { month: 'Jan', users: 11200, orders: 16900, revenue: 4200000 },
    { month: 'Feb', users: 12847, orders: 18920, revenue: 4820000 },
];

// ─── Admin API Functions ───────────────────────────────────────────────────────

export const adminApi = {
    // Dashboard
    getStats: async () => {
        const result = await adminRequest<any>('/stats');
        return result.success && result.data ? result.data.stats : mockStats;
    },

    getMonthlyGrowth: async () => {
        const result = await adminRequest<any>('/analytics/growth');
        return result.success && result.data ? result.data.data : mockMonthlyGrowth;
    },

    // Users
    getUsers: async (role?: string, status?: string, search?: string) => {
        const params = new URLSearchParams();
        if (role) params.append('role', role);
        if (status) params.append('status', status);
        if (search) params.append('search', search);
        const result = await adminRequest<any>(`/users?${params}`);
        return result.success && result.data ? result.data.users : mockUsers;
    },

    updateUserStatus: async (userId: string, status: 'active' | 'blocked' | 'pending') => {
        const result = await adminRequest(`/users/${userId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status }),
        });
        return result.success;
    },

    deleteUser: async (userId: string) => {
        const result = await adminRequest(`/users/${userId}`, { method: 'DELETE' });
        return result.success;
    },

    // Crops
    getCrops: async (status?: string) => {
        const result = await adminRequest<any>(`/crops${status ? `?status=${status}` : ''}`);
        return result.success && result.data ? result.data.crops : mockCrops;
    },

    updateCropStatus: async (cropId: string, status: string) => {
        const result = await adminRequest(`/crops/${cropId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status }),
        });
        return result.success;
    },

    toggleFeaturedCrop: async (cropId: string, featured: boolean) => {
        const result = await adminRequest(`/crops/${cropId}/featured`, {
            method: 'PUT',
            body: JSON.stringify({ featured }),
        });
        return result.success;
    },

    deleteCrop: async (cropId: string) => {
        const result = await adminRequest(`/crops/${cropId}`, { method: 'DELETE' });
        return result.success;
    },

    // Market Prices
    getMarketPrices: async () => {
        const result = await adminRequest<any>('/market-prices');
        return result.success && result.data ? result.data.prices || result.data : mockMarketPrices;
    },

    updateMarketPrice: async (id: string, price: number) => {
        const result = await adminRequest(`/market-prices/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ price }),
        });
        return result.success;
    },

    addMarketPrice: async (data: object) => {
        const result = await adminRequest('/market-prices', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        return result.success;
    },

    // Orders
    getOrders: async (status?: string, type?: string) => {
        const params = new URLSearchParams();
        if (status) params.append('status', status);
        if (type) params.append('type', type);
        const result = await adminRequest<any>(`/orders?${params}`);
        return result.success && result.data ? result.data.orders : mockOrders;
    },

    updateOrderStatus: async (orderId: string, status: string) => {
        const result = await adminRequest(`/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status }),
        });
        return result.success;
    },

    // Feedback
    getFeedback: async () => {
        const result = await adminRequest<any>('/feedback');
        return result.success && result.data ? result.data.feedback || result.data : mockFeedback;
    },

    deleteFeedback: async (feedbackId: string) => {
        const result = await adminRequest(`/feedback/${feedbackId}`, { method: 'DELETE' });
        return result.success;
    },

    // Chatbot
    getChatLogs: async () => {
        const result = await adminRequest<any>('/chatbot/logs');
        return result.success && result.data ? result.data.logs || result.data : mockChatLogs;
    },

    deleteChatLog: async (logId: string) => {
        const result = await adminRequest(`/chatbot/logs/${logId}`, { method: 'DELETE' });
        return result.success;
    },

    retrainModel: async () => {
        const result = await adminRequest('/chatbot/retrain', { method: 'POST' });
        return result.success;
    },

    // Diseases
    getDiseases: async () => {
        const result = await adminRequest<any>('/diseases');
        return result.success && result.data ? result.data.diseases || result.data : mockDiseases;
    },

    addDisease: async (data: object) => {
        const result = await adminRequest('/diseases', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        return result.success;
    },

    deleteDisease: async (diseaseId: string) => {
        const result = await adminRequest(`/diseases/${diseaseId}`, { method: 'DELETE' });
        return result.success;
    },

    // Notifications
    sendNotification: async (data: { title: string; message: string; target: string; type: string }) => {
        const result = await adminRequest('/notifications/send', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        return result.success;
    },

    getNotificationHistory: async () => {
        const result = await adminRequest<any>('/notifications/history');
        return result.success && result.data ? result.data.data || result.data : mockNotificationHistory;
    },

    // Activity Logs
    getActivityLogs: async () => {
        const result = await adminRequest<any>('/activity-logs');
        return result.success && result.data ? result.data.data || result.data : mockActivityLogs;
    },

    // Settings
    changePassword: async (currentPassword: string, newPassword: string) => {
        const result = await adminRequest('/settings/password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword }),
        });
        return result.success;
    },

    backupDatabase: async () => {
        const result = await adminRequest('/settings/backup', { method: 'POST' });
        return result.success;
    },
};

