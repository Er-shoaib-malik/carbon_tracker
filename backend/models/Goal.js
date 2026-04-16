const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    enum: ['transport', 'energy', 'food', 'shopping', 'waste', 'overall', 'other'],
    default: 'overall'
  },
  targetReduction: {
    type: Number,
    required: true // percentage reduction target
  },
  currentEmission: {
    type: Number,
    required: true // baseline kg CO2
  },
  targetEmission: {
    type: Number,
    required: true // target kg CO2
  },
  currentValue: {
    type: Number,
    default: 0 // current achieved kg CO2
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'failed', 'paused'],
    default: 'active'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  milestones: [{
    percentage: Number,
    achievedAt: Date,
    note: String
  }]
}, {
  timestamps: true
});

goalSchema.virtual('progress').get(function () {
  if (this.currentEmission === 0) return 0;
  const reduction = this.currentEmission - this.currentValue;
  const targetReduction = this.currentEmission - this.targetEmission;
  return Math.min(100, Math.round((reduction / targetReduction) * 100));
});

goalSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Goal', goalSchema);
