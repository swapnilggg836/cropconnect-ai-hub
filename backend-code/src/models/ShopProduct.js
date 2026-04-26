const mongoose = require('mongoose');

const ShopProductSchema = new mongoose.Schema({
  shop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ShopProfile',
    required: true
  },
  // Product Details
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    maxlength: 2000
  },
  category: {
    type: String,
    enum: [
      'fertilizers-chemical', 'fertilizers-organic', 'fertilizers-bio',
      'pesticides-insecticide', 'pesticides-fungicide', 'pesticides-herbicide', 'pesticides-bio',
      'seeds-vegetable', 'seeds-grain', 'seeds-pulse', 'seeds-hybrid', 'seeds-organic',
      'micronutrients', 'growth-promoters', 'soil-conditioners',
      'equipment-sprayers', 'equipment-tools', 'equipment-irrigation',
      'feed-cattle', 'feed-poultry', 'feed-fish',
      'accessories', 'packaging', 'other'
    ],
    required: true
  },
  subcategory: {
    type: String
  },
  // Brand & Composition
  brand: {
    type: String
  },
  manufacturer: {
    type: String
  },
  composition: {
    type: String // e.g., "N:P:K - 10:26:26"
  },
  activeIngredients: [{
    name: String,
    percentage: Number
  }],
  // Packaging
  packagingSize: {
    value: { type: Number, required: true },
    unit: { type: String, enum: ['g', 'kg', 'ml', 'l', 'piece', 'packet', 'bag'], default: 'kg' }
  },
  packagingType: {
    type: String,
    enum: ['bottle', 'packet', 'bag', 'drum', 'can', 'box', 'other'],
    default: 'packet'
  },
  // Pricing
  mrp: {
    type: Number,
    required: true
  },
  sellingPrice: {
    type: Number,
    required: true
  },
  discount: {
    type: Number,
    default: 0 // percentage
  },
  // Stock
  stockQuantity: {
    type: Number,
    default: 0
  },
  minOrderQuantity: {
    type: Number,
    default: 1
  },
  maxOrderQuantity: {
    type: Number
  },
  stockStatus: {
    type: String,
    enum: ['in-stock', 'low-stock', 'out-of-stock', 'coming-soon'],
    default: 'in-stock'
  },
  lowStockThreshold: {
    type: Number,
    default: 10
  },
  // Expiry
  expiryDate: {
    type: Date
  },
  manufacturingDate: {
    type: Date
  },
  batchNumber: {
    type: String
  },
  // Crop Suitability
  suitableFor: [{
    type: String // e.g., 'wheat', 'rice', 'cotton'
  }],
  applicationMethod: {
    type: String
  },
  dosage: {
    type: String
  },
  // Safety
  safetyInstructions: {
    type: String
  },
  precautions: [{
    type: String
  }],
  storageInstructions: {
    type: String
  },
  // Images
  images: [{
    url: String,
    isDefault: { type: Boolean, default: false }
  }],
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  // Stats
  views: {
    type: Number,
    default: 0
  },
  soldCount: {
    type: Number,
    default: 0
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

// Indexes
ShopProductSchema.index({ shop: 1, category: 1 });
ShopProductSchema.index({ name: 'text', description: 'text' });
ShopProductSchema.index({ sellingPrice: 1 });
ShopProductSchema.index({ stockStatus: 1 });
ShopProductSchema.index({ brand: 1 });

module.exports = mongoose.model('ShopProduct', ShopProductSchema);
