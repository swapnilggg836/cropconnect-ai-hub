const express = require('express');
const ShopProfile = require('../models/ShopProfile');
const ShopProduct = require('../models/ShopProduct');
const ShopOrder = require('../models/ShopOrder');
const Chat = require('../models/Chat');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ==================== SHOP PROFILES ====================

// @route   GET /api/shop-profiles
// @desc    Get all shops with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      shopType, city, state, delivery, open,
      rating, page = 1, limit = 20
    } = req.query;

    let query = { status: 'active' };

    if (shopType) query.shopType = shopType;
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (state) query['location.state'] = { $regex: state, $options: 'i' };
    if (delivery === 'true') query.deliveryAvailable = true;
    if (open === 'true') query.isOpen = true;
    if (rating) query.rating = { $gte: Number(rating) };

    const shops = await ShopProfile.find(query)
      .populate('user', 'name avatar')
      .sort({ isVerified: -1, rating: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await ShopProfile.countDocuments(query);

    res.json({
      success: true,
      shops,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/types
// @desc    Get shop types
// @access  Public
router.get('/types', (req, res) => {
  const shopTypes = [
    { id: 'fertilizer', name: 'Fertilizer Shop', nameHi: 'खाद दुकान' },
    { id: 'seeds', name: 'Seeds Shop', nameHi: 'बीज दुकान' },
    { id: 'pesticides', name: 'Pesticides Shop', nameHi: 'कीटनाशक दुकान' },
    { id: 'equipment', name: 'Equipment Shop', nameHi: 'उपकरण दुकान' },
    { id: 'feed', name: 'Animal Feed Shop', nameHi: 'पशु आहार दुकान' },
    { id: 'organic', name: 'Organic Products', nameHi: 'जैविक उत्पाद' },
    { id: 'irrigation', name: 'Irrigation Supplies', nameHi: 'सिंचाई सामग्री' },
    { id: 'nursery', name: 'Plant Nursery', nameHi: 'पौध नर्सरी' },
    { id: 'general', name: 'General Agri Store', nameHi: 'सामान्य कृषि दुकान' }
  ];

  res.json({ success: true, shopTypes });
});

// @route   GET /api/shop-profiles/:id
// @desc    Get single shop profile
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const shop = await ShopProfile.findById(req.params.id)
      .populate('user', 'name avatar')
      .populate('reviews.farmer', 'name avatar');

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    res.json({ success: true, shop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/shop-profiles
// @desc    Create shop profile
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const existing = await ShopProfile.findOne({ user: req.user._id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Shop already exists' });
    }

    const shop = await ShopProfile.create({
      ...req.body,
      user: req.user._id
    });

    res.status(201).json({ success: true, shop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/shop-profiles/me
// @desc    Update own shop profile
// @access  Private
router.put('/me', protect, async (req, res) => {
  try {
    let shop = await ShopProfile.findOne({ user: req.user._id });

    if (!shop) {
      shop = await ShopProfile.create({
        ...req.body,
        user: req.user._id
      });
    } else {
      shop = await ShopProfile.findOneAndUpdate(
        { user: req.user._id },
        { ...req.body, updatedAt: new Date() },
        { new: true }
      );
    }

    res.json({ success: true, shop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/shop-profiles/me/status
// @desc    Toggle shop open/close status
// @access  Private
router.put('/me/status', protect, async (req, res) => {
  try {
    const { isOpen } = req.body;

    const shop = await ShopProfile.findOneAndUpdate(
      { user: req.user._id },
      { isOpen, updatedAt: new Date() },
      { new: true }
    );

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    res.json({ success: true, shop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/me
// @desc    Get own shop profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id })
      .populate('reviews.farmer', 'name avatar');

    if (!shop) {
      return res.json({ success: true, shop: null });
    }

    res.json({ success: true, shop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== SHOP PRODUCTS ====================

// @route   GET /api/shop-profiles/:shopId/products
// @desc    Get shop products
// @access  Public
router.get('/:shopId/products', async (req, res) => {
  try {
    const { category, brand, minPrice, maxPrice, inStock, search, page = 1, limit = 20 } = req.query;

    let query = { shop: req.params.shopId, isActive: true };

    if (category) query.category = category;
    if (brand) query.brand = { $regex: brand, $options: 'i' };
    if (minPrice || maxPrice) {
      query.sellingPrice = {};
      if (minPrice) query.sellingPrice.$gte = Number(minPrice);
      if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
    }
    if (inStock === 'true') query.stockStatus = 'in-stock';
    if (search) query.$text = { $search: search };

    const products = await ShopProduct.find(query)
      .sort({ isFeatured: -1, soldCount: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await ShopProduct.countDocuments(query);

    res.json({
      success: true,
      products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/products/all
// @desc    Get all products across shops
// @access  Public
router.get('/products/all', async (req, res) => {
  try {
    const { category, brand, city, state, minPrice, maxPrice, search, page = 1, limit = 20 } = req.query;

    let query = { isActive: true };

    if (category) query.category = category;
    if (brand) query.brand = { $regex: brand, $options: 'i' };
    if (minPrice || maxPrice) {
      query.sellingPrice = {};
      if (minPrice) query.sellingPrice.$gte = Number(minPrice);
      if (maxPrice) query.sellingPrice.$lte = Number(maxPrice);
    }
    if (search) query.$text = { $search: search };

    const products = await ShopProduct.find(query)
      .populate({
        path: 'shop',
        match: city || state ? {
          ...(city && { 'location.city': { $regex: city, $options: 'i' } }),
          ...(state && { 'location.state': { $regex: state, $options: 'i' } })
        } : {},
        select: 'shopName location rating isOpen deliveryAvailable'
      })
      .sort({ soldCount: -1, createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    // Filter out products with null shop (didn't match location filter)
    const filteredProducts = products.filter(p => p.shop);
    const total = await ShopProduct.countDocuments(query);

    res.json({
      success: true,
      products: filteredProducts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/products/:productId
// @desc    Get single product
// @access  Public
router.get('/products/:productId', async (req, res) => {
  try {
    const product = await ShopProduct.findById(req.params.productId)
      .populate('shop', 'shopName location phone rating isOpen deliveryAvailable');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Increment views
    product.views += 1;
    await product.save();

    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/shop-profiles/products
// @desc    Add product to shop
// @access  Private
router.post('/products', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Create shop profile first' });
    }

    const product = await ShopProduct.create({
      ...req.body,
      shop: shop._id
    });

    // Update shop product count
    shop.totalProducts += 1;
    await shop.save();

    res.status(201).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/shop-profiles/products/:productId
// @desc    Update product
// @access  Private
router.put('/products/:productId', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    const product = await ShopProduct.findById(req.params.productId);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.shop.toString() !== shop?._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const updatedProduct = await ShopProduct.findByIdAndUpdate(
      req.params.productId,
      { ...req.body, updatedAt: new Date() },
      { new: true }
    );

    res.json({ success: true, product: updatedProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/shop-profiles/products/:productId
// @desc    Delete product
// @access  Private
router.delete('/products/:productId', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    const product = await ShopProduct.findById(req.params.productId);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.shop.toString() !== shop?._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    await product.deleteOne();

    // Update shop product count
    shop.totalProducts = Math.max(0, shop.totalProducts - 1);
    await shop.save();

    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/my-products
// @desc    Get own shop's products
// @access  Private
router.get('/my-products', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const { category, stockStatus, page = 1, limit = 20 } = req.query;

    let query = { shop: shop._id };
    if (category) query.category = category;
    if (stockStatus) query.stockStatus = stockStatus;

    const products = await ShopProduct.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await ShopProduct.countDocuments(query);

    res.json({
      success: true,
      products,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== SHOP ORDERS ====================

// @route   POST /api/shop-profiles/:shopId/orders
// @desc    Place order
// @access  Private
router.post('/:shopId/orders', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findById(req.params.shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    // Create chat
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, shop.user] }
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [req.user._id, shop.user],
        chatType: 'direct'
      });
    }

    const order = await ShopOrder.create({
      farmer: req.user._id,
      shop: shop._id,
      ...req.body,
      chatId: chat._id,
      statusHistory: [{
        status: req.body.isQuotationRequest ? 'pending' : 'pending',
        timestamp: new Date(),
        note: req.body.isQuotationRequest ? 'Quotation requested' : 'Order placed',
        updatedBy: 'farmer'
      }]
    });

    // Update shop order count
    shop.totalOrders += 1;
    await shop.save();

    // Notify shop owner
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${shop.user}`).emit('new-order', {
        orderId: order._id,
        orderNumber: order.orderNumber
      });
    }

    res.status(201).json({ success: true, order, chatId: chat._id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/orders/farmer
// @desc    Get farmer's orders
// @access  Private
router.get('/orders/farmer', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    let query = { farmer: req.user._id };
    if (status) query.status = status;

    const orders = await ShopOrder.find(query)
      .populate('shop', 'shopName location phone')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await ShopOrder.countDocuments(query);

    res.json({
      success: true,
      orders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/orders/shop
// @desc    Get shop's orders
// @access  Private
router.get('/orders/shop', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const { status, page = 1, limit = 20 } = req.query;

    let query = { shop: shop._id };
    if (status) query.status = status;

    const orders = await ShopOrder.find(query)
      .populate('farmer', 'name phone avatar')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await ShopOrder.countDocuments(query);

    res.json({
      success: true,
      orders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/shop-profiles/orders/:orderId/status
// @desc    Update order status
// @access  Private
router.put('/orders/:orderId/status', protect, async (req, res) => {
  try {
    const { status, note } = req.body;
    const order = await ShopOrder.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const shop = await ShopProfile.findOne({ user: req.user._id });
    const isShop = shop && order.shop.toString() === shop._id.toString();
    const isFarmer = order.farmer.toString() === req.user._id.toString();

    if (!isShop && !isFarmer) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      timestamp: new Date(),
      note,
      updatedBy: isShop ? 'shop' : 'farmer'
    });

    if (status === 'delivered') {
      order.actualDeliveryDate = new Date();

      // Update shop sales
      if (shop) {
        shop.totalSales += order.totalAmount;
        await shop.save();
      }

      // Update product sold counts
      for (const item of order.items) {
        await ShopProduct.findByIdAndUpdate(item.product, {
          $inc: { soldCount: item.quantity, stockQuantity: -item.quantity }
        });
      }
    }

    order.updatedAt = new Date();
    await order.save();

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/shop-profiles/orders/:orderId/rate
// @desc    Rate order
// @access  Private
router.post('/orders/:orderId/rate', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const order = await ShopOrder.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.farmer.toString() !== req.user._id.toString()) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ success: false, message: 'Can only rate delivered orders' });
    }

    order.rating = { score: rating, comment, createdAt: new Date() };
    await order.save();

    // Update shop rating
    const shop = await ShopProfile.findById(order.shop);
    if (shop) {
      shop.reviews.push({
        farmer: req.user._id,
        rating,
        comment,
        orderId: order._id
      });

      const totalRating = shop.reviews.reduce((sum, r) => sum + r.rating, 0);
      shop.rating = totalRating / shop.reviews.length;
      shop.reviewCount = shop.reviews.length;
      await shop.save();
    }

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/analytics
// @desc    Get shop analytics
// @access  Private
router.get('/analytics', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const orderStats = await ShopOrder.aggregate([
      { $match: { shop: shop._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    const topProducts = await ShopProduct.find({ shop: shop._id })
      .sort({ soldCount: -1 })
      .limit(10)
      .select('name soldCount sellingPrice');

    const recentOrders = await ShopOrder.find({ shop: shop._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('farmer', 'name');

    res.json({
      success: true,
      stats: {
        totalProducts: shop.totalProducts,
        totalOrders: shop.totalOrders,
        totalSales: shop.totalSales,
        rating: shop.rating,
        reviewCount: shop.reviewCount,
        orderStats,
        topProducts,
        recentOrders
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/shop-profiles/me/dashboard
// @desc    Get shop dashboard stats (combined)
// @access  Private
router.get('/me/dashboard', protect, async (req, res) => {
  try {
    const shop = await ShopProfile.findOne({ user: req.user._id });
    if (!shop) {
      return res.json({ success: true, shop: null });
    }

    // Get products
    const allProducts = await ShopProduct.find({ shop: shop._id, isActive: true });

    // Low stock alerts (less than 10 units)
    const lowStockProducts = allProducts
      .filter(p => p.stockQuantity <= 10)
      .map(p => ({
        _id: p._id,
        name: p.name,
        stockQuantity: p.stockQuantity,
        sellingPrice: p.sellingPrice,
        category: p.category
      }))
      .slice(0, 10);

    // Order stats
    const orders = await ShopOrder.find({ shop: shop._id })
      .sort({ createdAt: -1 })
      .populate('farmer', 'name avatar phone')
      .limit(50);

    const pendingOrders = orders.filter(o => ['pending', 'confirmed'].includes(o.status));
    const recentOrders = orders.slice(0, 8);

    const totalRevenue = orders
      .filter(o => o.status === 'delivered')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const totalOrders = orders.length;

    res.json({
      success: true,
      stats: {
        totalProducts: allProducts.length,
        totalOrders,
        totalRevenue,
        pendingOrders: pendingOrders.length,
        rating: shop.rating || 0,
        reviewCount: shop.reviewCount || 0,
        lowStockCount: lowStockProducts.length,
        shopType: shop.shopType,
        shopName: shop.shopName
      },
      lowStockProducts,
      recentOrders,
      pendingOrders: pendingOrders.slice(0, 8),
      shop: {
        _id: shop._id,
        shopName: shop.shopName,
        shopType: shop.shopType,
        isOpen: shop.isOpen,
        rating: shop.rating,
        reviewCount: shop.reviewCount
      }
    });
  } catch (error) {
    console.error('Shop dashboard error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

