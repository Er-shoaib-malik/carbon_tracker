const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['transport', 'energy', 'food', 'shopping', 'waste', 'other']
  },
  subCategory: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  value: {
    type: Number,
    required: true // e.g. km driven, kWh used, kg of food
  },
  unit: {
    type: String,
    required: true // km, kWh, kg, items, etc.
  },
  carbonEmission: {
    type: Number,
    required: true // calculated CO2 in kg
  },
  date: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    default: ''
  },
  tags: [String],
  isOffset: {
    type: Boolean,
    default: false
  },
  offsetAmount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for faster queries
activitySchema.index({ user: 1, date: -1 });
activitySchema.index({ user: 1, category: 1 });

// Carbon emission factors (kg CO2 per unit)
const EMISSION_FACTORS = {
  transport: {
    car_petrol: 0.21,       // per km
    car_diesel: 0.17,       // per km
    car_electric: 0.05,     // per km
    motorcycle: 0.11,       // per km
    bus: 0.089,             // per km
    train: 0.041,           // per km
    flight_domestic: 0.255, // per km
    flight_international: 0.195, // per km
    bicycle: 0,             // per km
    walking: 0              // per km
  },
  energy: {
    electricity: 0.233,     // per kWh
    natural_gas: 2.04,      // per cubic meter
    lpg: 1.51,              // per liter
    coal: 2.42,             // per kg
    solar: 0.05,            // per kWh
    wood: 1.9               // per kg
  },
  food: {
    beef: 27,               // per kg
    lamb: 39.2,             // per kg
    pork: 12.1,             // per kg
    chicken: 6.9,           // per kg
    fish: 6.1,              // per kg
    dairy: 3.2,             // per kg
    eggs: 4.5,              // per kg
    vegetables: 2.0,        // per kg
    fruits: 1.1,            // per kg
    grains: 1.4,            // per kg
    nuts: 2.3,              // per kg
    vegan_meal: 0.5,        // per meal
    vegetarian_meal: 1.2,   // per meal
    meat_meal: 3.3          // per meal
  },
  shopping: {
    clothing: 20,           // per item
    electronics: 70,        // per item
    furniture: 100,         // per item
    books: 1,               // per item
    plastic_item: 3.5,      // per item
    online_order: 0.5       // per order
  },
  waste: {
    landfill: 0.5,          // per kg
    recycled: 0.1,          // per kg
    composted: 0.05,        // per kg
    incinerated: 0.9        // per kg
  },
  other: {
    streaming_video: 0.036, // per hour
    internet_usage: 0.003,  // per hour
    office_work: 0.032,     // per hour
    hotel_stay: 31.5        // per night
  }
};

// Static method to calculate emission
activitySchema.statics.calculateEmission = function (category, subCategory, value) {
  const factors = EMISSION_FACTORS[category];
  if (!factors) return value * 0.1; // default factor
  const factor = factors[subCategory] || 0.1;
  return Math.round(value * factor * 100) / 100;
};

activitySchema.statics.getEmissionFactors = function () {
  return EMISSION_FACTORS;
};

module.exports = mongoose.model('Activity', activitySchema);
