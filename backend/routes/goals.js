const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

// GET /api/goals
router.get('/', protect, async (req, res) => {
  try {
    const { status } = req.query;
    const query = { user: req.user._id };
    if (status) query.status = status;

    const goals = await Goal.find(query).sort('-createdAt');

    // Compute current values from activities
    const enrichedGoals = await Promise.all(goals.map(async (goal) => {
      const now = new Date();
      const emission = await Activity.aggregate([
        {
          $match: {
            user: req.user._id,
            date: { $gte: goal.startDate, $lte: now },
            ...(goal.category !== 'overall' ? { category: goal.category } : {})
          }
        },
        { $group: { _id: null, total: { $sum: '$carbonEmission' } } }
      ]);

      const currentValue = emission[0]?.total || 0;
      await Goal.findByIdAndUpdate(goal._id, { currentValue });

      const g = goal.toJSON();
      g.currentValue = Math.round(currentValue * 100) / 100;
      return g;
    }));

    res.json({ success: true, data: enrichedGoals });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/goals
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, category, targetReduction, currentEmission, endDate, priority } = req.body;

    if (!title || !targetReduction || !currentEmission || !endDate) {
      return res.status(400).json({ success: false, message: 'title, targetReduction, currentEmission, endDate are required.' });
    }

    const targetEmission = currentEmission * (1 - targetReduction / 100);

    const goal = await Goal.create({
      user: req.user._id,
      title,
      description,
      category: category || 'overall',
      targetReduction: parseFloat(targetReduction),
      currentEmission: parseFloat(currentEmission),
      targetEmission: Math.round(targetEmission * 100) / 100,
      endDate: new Date(endDate),
      priority: priority || 'medium'
    });

    res.status(201).json({ success: true, message: 'Goal created!', data: goal });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/goals/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found.' });
    res.json({ success: true, message: 'Goal updated!', data: goal });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/goals/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: 'Goal not found.' });
    res.json({ success: true, message: 'Goal deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
