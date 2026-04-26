const mongoose = require('mongoose');

const ShopOrderSchema = new mongoose.Schema({
  // Parties
  farmer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  shop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ShopProfile',
    required: true
  },
  // Order Number
  orderNumber: {
    type: String,
    unique: true
  },
  // Items
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'ShopProduct', required: true },
    productName: String,
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true }
  }],
  // Pricing
  subtotal: {
    type: Number,
    required: true
  },
  discountAmount: {
    type: Number,
    default: 0
  },
  deliveryCharges: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true
  },
  // Delivery
  deliveryType: {
    type: String,
    enum: ['pickup', 'delivery'],
    default: 'pickup'
  },
  deliveryAddress: {
    address: String,
    city: String,
    state: String,
    pincode: String,
    landmark: String,
    contactName: String,
    contactPhone: String
  },
  expectedDeliveryDate: {
    type: Date
  },
  actualDeliveryDate: {
    type: Date
  },
  // Payment
  paymentMethod: {
    type: String,
    enum: ['cash', 'upi', 'card', 'bank-transfer', 'cod'],
    default: 'cod'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'completed', 'refunded', 'failed'],
    default: 'pending'
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  paymentDetails: {
    transactionId: String,
    paymentDate: Date,
    paymentMode: String
  },
  // Order Status
  status: {
    type: String,
    enum: [
      'pending',        // Order placed
      'confirmed',      // Shop confirmed
      'rejected',       // Shop rejected
      'processing',     // Being prepared
      'packed',         // Ready for pickup/delivery
      'dispatched',     // Out for delivery
      'delivered',      // Delivered/Picked up
      'cancelled',      // Cancelled
      'returned'        // Returned
    ],
    default: 'pending'
  },
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String,
    updatedBy: { type: String, enum: ['farmer', 'shop', 'system'] }
  }],
  // Quotation (for bulk orders)
  isQuotationRequest: {
    type: Boolean,
    default: false
  },
  quotation: {
    requestedAt: Date,
    respondedAt: Date,
    quotedPrice: Number,
    validity: Date,
    notes: String,
    status: { type: String, enum: ['pending', 'sent', 'accepted', 'rejected', 'expired'] }
  },
  // Chat
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat'
  },
  // Cancellation
  cancellation: {
    cancelledBy: { type: String, enum: ['farmer', 'shop'] },
    reason: String,
    cancelledAt: Date,
    refundAmount: Number,
    refundStatus: { type: String, enum: ['pending', 'processed', 'completed'] }
  },
  // Rating
  rating: {
    score: { type: Number, min: 1, max: 5 },
    comment: String,
    createdAt: Date
  },
  // Notes
  farmerNotes: {
    type: String
  },
  shopNotes: {
    type: String
  },
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Generate order number before saving
ShopOrderSchema.pre('save', async function(next) {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = 'ORD';
    const timestamp = date.getFullYear().toString().slice(-2) + 
                      String(date.getMonth() + 1).padStart(2, '0') +
                      String(date.getDate()).padStart(2, '0');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.orderNumber = `${prefix}${timestamp}${random}`;
  }
  next();
});

// Indexes
ShopOrderSchema.index({ farmer: 1, createdAt: -1 });
ShopOrderSchema.index({ shop: 1, createdAt: -1 });
ShopOrderSchema.index({ status: 1 });
ShopOrderSchema.index({ orderNumber: 1 });

module.exports = mongoose.model('ShopOrder', ShopOrderSchema);
