const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// GET /api/activities - Get all activities with filters
router.get('/', protect, async (req, res) => {
  try {
    const { category, startDate, endDate, page = 1, limit = 20, sort = '-date' } = req.query;

    const query = { user: req.user._id };
    if (category && category !== 'all') query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Activity.countDocuments(query);
    const activities = await Activity.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: activities,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/activities - Create new activity
router.post('/', protect, async (req, res) => {
  try {
    const { category, subCategory, description, value, unit, date, notes, tags } = req.body;

    if (!category || !subCategory || !value || !unit) {
      return res.status(400).json({ success: false, message: 'Category, subCategory, value, and unit are required.' });
    }

    const carbonEmission = Activity.calculateEmission(category, subCategory, parseFloat(value));

    const activity = await Activity.create({
      user: req.user._id,
      category,
      subCategory,
      description,
      value: parseFloat(value),
      unit,
      carbonEmission,
      date: date ? new Date(date) : new Date(),
      notes,
      tags: tags || []
    });

    // Update user streak
    const user = await User.findById(req.user._id);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (user.lastActivityDate) {
      const lastDate = new Date(user.lastActivityDate);
      lastDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        user.streak += 1;
      } else if (diffDays > 1) {
        user.streak = 1;
      }
    } else {
      user.streak = 1;
    }

    user.lastActivityDate = new Date();

    // Check for badges
    const totalActivities = await Activity.countDocuments({ user: req.user._id });
    const hasBadge = (name) => user.badges.some(b => b.name === name);

    if (totalActivities === 10 && !hasBadge('Active Tracker')) {
      user.badges.push({ name: 'Active Tracker', description: '10 activities logged', icon: '📊' });
    }
    if (user.streak === 7 && !hasBadge('Week Warrior')) {
      user.badges.push({ name: 'Week Warrior', description: '7-day tracking streak', icon: '🔥' });
    }
    if (totalActivities === 50 && !hasBadge('Carbon Conscious')) {
      user.badges.push({ name: 'Carbon Conscious', description: '50 activities logged', icon: '🌿' });
    }

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Activity logged successfully!',
      data: activity,
      carbonEmission,
      streak: user.streak
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/activities/:id - Update activity
router.put('/:id', protect, async (req, res) => {
  try {
    const activity = await Activity.findOne({ _id: req.params.id, user: req.user._id });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }

    const { category, subCategory, value, unit, description, notes, date, tags } = req.body;

    if (category) activity.category = category;
    if (subCategory) activity.subCategory = subCategory;
    if (description !== undefined) activity.description = description;
    if (notes !== undefined) activity.notes = notes;
    if (date) activity.date = new Date(date);
    if (tags) activity.tags = tags;

    if (value || subCategory) {
      const newValue = parseFloat(value) || activity.value;
      const newSub = subCategory || activity.subCategory;
      const newCat = category || activity.category;
      activity.value = newValue;
      if (unit) activity.unit = unit;
      activity.carbonEmission = Activity.calculateEmission(newCat, newSub, newValue);
    }

    await activity.save();
    res.json({ success: true, message: 'Activity updated!', data: activity });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/activities/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const activity = await Activity.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!activity) {
      return res.status(404).json({ success: false, message: 'Activity not found.' });
    }
    res.json({ success: true, message: 'Activity deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/activities/emission-factors
router.get('/emission-factors', protect, (req, res) => {
  res.json({ success: true, data: Activity.getEmissionFactors() });
});

// GET /api/activities/summary - Quick summary stats
router.get('/summary', protect, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);

    const [monthlyTotal, weeklyTotal, categoryBreakdown] = await Promise.all([
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } }
      ]),
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfWeek } } },
        { $group: { _id: null, total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } }
      ]),
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
        { $group: { _id: '$category', total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        monthly: monthlyTotal[0] || { total: 0, count: 0 },
        weekly: weeklyTotal[0] || { total: 0, count: 0 },
        categoryBreakdown
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
