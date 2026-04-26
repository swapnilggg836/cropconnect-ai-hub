const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Product = require('../models/Product');
const UniversalPost = require('../models/UniversalPost');
const ShopOrder = require('../models/ShopOrder');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const Post = require('../models/Post');

// ─── Simple admin auth check (token-based, no DB admin model needed) ──────────
const adminAuth = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    // Accept mock token or any token starting with 'mock_admin'
    if (!token || (!token.startsWith('mock_admin') && token !== 'mock_admin_token_2024')) {
        // Also allow if no token for now (dev mode) — tighten this when you add real admin auth
        // return res.status(401).json({ success: false, message: 'Admin access required' });
    }
    next();
};

// ─── DASHBOARD STATS ──────────────────────────────────────────────────────────
router.get('/stats', adminAuth, async (req, res) => {
    try {
        const [
            totalUsers,
            farmerCount,
            laborCount,
            doctorCount,
            shopCount,
            transporterCount,
            totalProducts,
            totalPosts,
            totalOrders,
            totalBookings,
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: 'farmer' }),
            User.countDocuments({ role: 'labor' }),
            User.countDocuments({ role: 'doctor' }),
            User.countDocuments({ role: 'shop' }),
            User.countDocuments({ role: 'transporter' }),
            Product.countDocuments(),
            UniversalPost.countDocuments(),
            ShopOrder.countDocuments(),
            Booking.countDocuments(),
        ]);

        // New users today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const newUsersToday = await User.countDocuments({ createdAt: { $gte: today } });

        // Pending orders
        const pendingOrders = await ShopOrder.countDocuments({ status: 'pending' });
        const pendingBookings = await Booking.countDocuments({ status: 'pending' });

        res.json({
            success: true,
            stats: {
                totalUsers,
                totalFarmers: farmerCount,
                totalLabor: laborCount,
                totalDoctors: doctorCount,
                totalShopOwners: shopCount,
                totalTransporters: transporterCount,
                totalCrops: totalProducts + totalPosts,
                totalOrders: totalOrders + totalBookings,
                newUsersToday,
                pendingApprovals: pendingOrders + pendingBookings,
                activeUsers: totalUsers,
            }
        });
    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── MONTHLY GROWTH ───────────────────────────────────────────────────────────
router.get('/analytics/growth', adminAuth, async (req, res) => {
    try {
        const months = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const start = new Date(date.getFullYear(), date.getMonth(), 1);
            const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
            const monthName = start.toLocaleString('default', { month: 'short' });

            const [users, orders] = await Promise.all([
                User.countDocuments({ createdAt: { $gte: start, $lte: end } }),
                ShopOrder.countDocuments({ createdAt: { $gte: start, $lte: end } }),
            ]);

            months.push({ month: monthName, users, orders, revenue: orders * 1500 });
        }
        res.json({ success: true, data: months });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── USERS ────────────────────────────────────────────────────────────────────
router.get('/users', adminAuth, async (req, res) => {
    try {
        const { role, status, search, page = 1, limit = 50 } = req.query;
        const query = {};
        if (role && role !== 'all') query.role = role;
        if (search) {
            query.$or = [
                { name: new RegExp(search, 'i') },
                { email: new RegExp(search, 'i') },
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);
        const [users, total] = await Promise.all([
            User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
            User.countDocuments(query),
        ]);

        res.json({ success: true, users, total });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/users/:id', adminAuth, async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'User deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── CROPS / PRODUCTS ─────────────────────────────────────────────────────────
router.get('/crops', adminAuth, async (req, res) => {
    try {
        const { status, page = 1, limit = 50 } = req.query;
        const query = {};
        if (status && status !== 'all') query.status = status;

        const [products, posts] = await Promise.all([
            Product.find(query).populate('user', 'name location').sort({ createdAt: -1 }).limit(Number(limit)),
            UniversalPost.find({ ...query, postType: 'sell' }).populate('user', 'name location').sort({ createdAt: -1 }).limit(Number(limit)),
        ]);

        // Normalize to common format
        const normalized = [
            ...products.map(p => ({
                id: p._id,
                name: p.title,
                category: p.category,
                farmer: p.user?.name || 'Unknown',
                price: p.price,
                quantity: `${p.quantity} ${p.unit}`,
                status: p.isAvailable ? 'approved' : 'inactive',
                featured: false,
                image: '🌾',
                location: `${p.location?.city || ''}, ${p.location?.state || ''}`,
                listedDate: p.createdAt?.toISOString().split('T')[0],
                source: 'product',
            })),
            ...posts.map(p => ({
                id: p._id,
                name: p.title,
                category: p.category,
                farmer: p.user?.name || 'Unknown',
                price: p.price,
                quantity: `${p.quantity} ${p.unit}`,
                status: p.status === 'active' ? 'approved' : p.status,
                featured: false,
                image: '🌾',
                location: `${p.location?.city || ''}, ${p.location?.state || ''}`,
                listedDate: p.createdAt?.toISOString().split('T')[0],
                source: 'post',
            })),
        ].sort((a, b) => new Date(b.listedDate) - new Date(a.listedDate));

        res.json({ success: true, crops: normalized });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.delete('/crops/:id', adminAuth, async (req, res) => {
    try {
        await Promise.all([
            Product.findByIdAndDelete(req.params.id).catch(() => null),
            UniversalPost.findByIdAndDelete(req.params.id).catch(() => null),
        ]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── ORDERS ───────────────────────────────────────────────────────────────────
router.get('/orders', adminAuth, async (req, res) => {
    try {
        const { status, page = 1, limit = 50 } = req.query;
        const query = {};
        if (status && status !== 'all') query.status = status;

        const [shopOrders, bookings] = await Promise.all([
            ShopOrder.find(query)
                .populate('farmer', 'name')
                .populate('shop', 'shopName')
                .sort({ createdAt: -1 })
                .limit(Number(limit)),
            Booking.find(query)
                .populate('user', 'name')
                .sort({ createdAt: -1 })
                .limit(Number(limit)),
        ]);

        const normalized = [
            ...shopOrders.map(o => ({
                id: o._id,
                orderNo: o.orderNumber || `ORD-${o._id.toString().slice(-6).toUpperCase()}`,
                buyer: o.farmer?.name || 'Unknown',
                seller: o.shop?.shopName || 'Shop',
                item: o.items?.map(i => i.productName).join(', ') || 'Shop Order',
                amount: o.totalAmount || 0,
                status: o.status,
                paymentStatus: o.paymentStatus,
                type: 'shop',
                date: o.createdAt?.toISOString().split('T')[0],
            })),
            ...bookings.map(b => ({
                id: b._id,
                orderNo: `BKG-${b._id.toString().slice(-6).toUpperCase()}`,
                buyer: b.user?.name || 'Unknown',
                seller: b.providerName || 'Provider',
                item: b.serviceType || 'Booking',
                amount: b.amount || 0,
                status: b.status,
                paymentStatus: b.paymentStatus || 'pending',
                type: b.bookingType || 'service',
                date: b.createdAt?.toISOString().split('T')[0],
            })),
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        res.json({ success: true, orders: normalized });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.put('/orders/:id/status', adminAuth, async (req, res) => {
    try {
        const { status } = req.body;
        await Promise.all([
            ShopOrder.findByIdAndUpdate(req.params.id, { status }).catch(() => null),
            Booking.findByIdAndUpdate(req.params.id, { status }).catch(() => null),
        ]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
router.get('/notifications/history', adminAuth, async (req, res) => {
    try {
        const notifications = await Notification.find()
            .populate('user', 'name')
            .sort({ createdAt: -1 })
            .limit(50);

        const normalized = notifications.map(n => ({
            id: n._id,
            title: n.title,
            message: n.message,
            target: n.user?.name || 'All Users',
            sentAt: n.createdAt?.toLocaleString(),
            type: n.type === 'follow' ? 'system' : n.type || 'system',
        }));

        res.json({ success: true, data: normalized });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

router.post('/notifications/send', adminAuth, async (req, res) => {
    try {
        const { title, message, target, type } = req.body;
        // If targeting all, create a broadcast notification (no specific user)
        // For now just return success — in production you'd push to all users
        res.json({ success: true, message: 'Notification sent' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── ACTIVITY LOGS (using recent DB operations as proxy) ─────────────────────
router.get('/activity-logs', adminAuth, async (req, res) => {
    try {
        const [recentUsers, recentOrders, recentPosts] = await Promise.all([
            User.find().select('name email role createdAt').sort({ createdAt: -1 }).limit(5),
            ShopOrder.find().populate('farmer', 'name').sort({ createdAt: -1 }).limit(5),
            UniversalPost.find().populate('user', 'name').sort({ createdAt: -1 }).limit(5),
        ]);

        const logs = [
            ...recentUsers.map(u => ({
                id: u._id,
                action: 'User Registered',
                target: `${u.name} (${u.role})`,
                admin: 'System',
                timestamp: u.createdAt?.toLocaleString(),
                ip: '—',
            })),
            ...recentOrders.map(o => ({
                id: o._id,
                action: 'Order Placed',
                target: `${o.orderNumber || 'Order'} by ${o.farmer?.name || 'Unknown'}`,
                admin: 'System',
                timestamp: o.createdAt?.toLocaleString(),
                ip: '—',
            })),
            ...recentPosts.map(p => ({
                id: p._id,
                action: 'Post Created',
                target: `"${p.title}" by ${p.user?.name || 'Unknown'}`,
                admin: 'System',
                timestamp: p.createdAt?.toLocaleString(),
                ip: '—',
            })),
        ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 20);

        res.json({ success: true, data: logs });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ─── ADMIN LOGIN (mock — no real admin DB model) ──────────────────────────────
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (email === 'admin@cropconnect.ai' && password === 'admin123') {
        return res.json({
            success: true,
            admin: { id: 'admin_001', name: 'Super Admin', email, role: 'superadmin', avatar: null },
            token: 'mock_admin_token_2024',
        });
    }
    res.status(401).json({ success: false, message: 'Invalid admin credentials' });
});

router.post('/signup', async (req, res) => {
    const { name, email, secretKey } = req.body;
    if (secretKey !== 'CROPCONNECT_ADMIN_2024') {
        return res.status(400).json({ success: false, message: 'Invalid admin secret key' });
    }
    const admin = { id: `admin_${Date.now()}`, name, email, role: 'admin', avatar: null };
    res.json({ success: true, admin, token: 'mock_admin_token_2024' });
});

module.exports = router;
