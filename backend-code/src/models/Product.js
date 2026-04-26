const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Product title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Product description is required']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      // Vegetables (20+)
      'vegetables-tomato', 'vegetables-onion', 'vegetables-potato', 'vegetables-cabbage',
      'vegetables-cauliflower', 'vegetables-brinjal', 'vegetables-ladyfinger', 'vegetables-spinach',
      'vegetables-carrot', 'vegetables-radish', 'vegetables-cucumber', 'vegetables-pumpkin',
      'vegetables-bottle-gourd', 'vegetables-bitter-gourd', 'vegetables-beans', 'vegetables-peas',
      'vegetables-capsicum', 'vegetables-chilli', 'vegetables-ginger', 'vegetables-garlic',
      // Fruits (15+)
      'fruits-mango', 'fruits-banana', 'fruits-apple', 'fruits-grapes', 'fruits-orange',
      'fruits-pomegranate', 'fruits-guava', 'fruits-papaya', 'fruits-watermelon', 'fruits-coconut',
      'fruits-lemon', 'fruits-pineapple', 'fruits-custard-apple', 'fruits-sapota', 'fruits-jackfruit',
      // Grains & Cereals (15+)
      'grains-wheat', 'grains-rice', 'grains-maize', 'grains-bajra', 'grains-jowar',
      'grains-ragi', 'grains-barley', 'grains-oats', 'grains-quinoa', 'grains-millets',
      'grains-paddy', 'grains-broken-rice', 'grains-wheat-flour', 'grains-rice-flour', 'grains-semolina',
      // Pulses & Legumes (10+)
      'pulses-chana', 'pulses-toor', 'pulses-moong', 'pulses-urad', 'pulses-masoor',
      'pulses-rajma', 'pulses-lobia', 'pulses-soybean', 'pulses-groundnut', 'pulses-peanut',
      // Oilseeds (8+)
      'oilseeds-mustard', 'oilseeds-sunflower', 'oilseeds-sesame', 'oilseeds-linseed',
      'oilseeds-castor', 'oilseeds-safflower', 'oilseeds-niger', 'oilseeds-coconut-oil',
      // Cash Crops (10+)
      'cash-cotton', 'cash-sugarcane', 'cash-jute', 'cash-tobacco', 'cash-tea',
      'cash-coffee', 'cash-rubber', 'cash-turmeric', 'cash-cardamom', 'cash-pepper',
      // Seeds (10+)
      'seeds-vegetable', 'seeds-flower', 'seeds-grain', 'seeds-hybrid', 'seeds-organic',
      'seeds-certified', 'seeds-foundation', 'seeds-breeder', 'seeds-treated', 'seeds-untreated',
      // Fertilizers (10+)
      'fertilizer-urea', 'fertilizer-dap', 'fertilizer-npk', 'fertilizer-potash',
      'fertilizer-organic', 'fertilizer-vermicompost', 'fertilizer-bio', 'fertilizer-micronutrient',
      'fertilizer-liquid', 'fertilizer-slow-release',
      // Pesticides & Chemicals (8+)
      'pesticide-insecticide', 'pesticide-fungicide', 'pesticide-herbicide', 'pesticide-rodenticide',
      'pesticide-bio', 'pesticide-organic', 'pesticide-growth-regulator', 'pesticide-weedicide',
      // Equipment & Machinery (15+)
      'equipment-tractor', 'equipment-cultivator', 'equipment-plough', 'equipment-harrow',
      'equipment-seeder', 'equipment-sprayer', 'equipment-harvester', 'equipment-thresher',
      'equipment-pump', 'equipment-generator', 'equipment-drip-irrigation', 'equipment-sprinkler',
      'equipment-power-tiller', 'equipment-rotavator', 'equipment-trailer',
      // Animal Feed (8+)
      'feed-cattle', 'feed-poultry', 'feed-fish', 'feed-goat', 'feed-pig',
      'feed-horse', 'feed-rabbit', 'feed-mineral-mixture',
      // Dairy Products (6+)
      'dairy-milk', 'dairy-ghee', 'dairy-butter', 'dairy-curd', 'dairy-paneer', 'dairy-cheese',
      // Livestock (8+)
      'livestock-cow', 'livestock-buffalo', 'livestock-goat', 'livestock-sheep',
      'livestock-poultry', 'livestock-pig', 'livestock-horse', 'livestock-fish-fingerlings',
      // Others
      'other-honey', 'other-spices', 'other-herbs', 'other-flowers', 'other-nursery',
      'other-packaging', 'other-storage', 'other-misc'
    ]
  },
  price: {
    type: Number,
    required: [true, 'Price is required']
  },
  unit: {
    type: String,
    required: true,
    enum: ['kg', 'quintal', 'ton', 'piece', 'dozen', 'liter', 'bag', 'bundle', 'acre']
  },
  quantity: {
    type: Number,
    required: true
  },
  images: [{
    type: String
  }],
  location: {
    city: { type: String, required: true },
    district: { type: String },
    state: { type: String, required: true },
    pincode: { type: String }
  },
  isNegotiable: {
    type: Boolean,
    default: true
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  views: {
    type: Number,
    default: 0
  },
  interestedBuyers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for search and filtering
ProductSchema.index({ category: 1, 'location.state': 1, 'location.city': 1 });
ProductSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Product', ProductSchema);
