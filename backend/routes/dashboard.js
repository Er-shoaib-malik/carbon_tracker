const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const Goal = require('../models/Goal');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// GET /api/dashboard/overview
router.get('/overview', protect, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      monthlyEmission,
      lastMonthEmission,
      yearlyEmission,
      totalEmission,
      categoryBreakdown,
      recentActivities,
      activeGoals,
      user
    ] = await Promise.all([
      // This month total
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } }
      ]),
      // Last month total
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: null, total: { $sum: '$carbonEmission' } } }
      ]),
      // This year total
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfYear } } },
        { $group: { _id: null, total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } }
      ]),
      // All time total
      Activity.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: null, total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } }
      ]),
      // Category breakdown this month
      Activity.aggregate([
        { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
        { $group: { _id: '$category', total: { $sum: '$carbonEmission' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]),
      // Recent 5 activities
      Activity.find({ user: req.user._id }).sort('-date').limit(5),
      // Active goals
      Goal.find({ user: req.user._id, status: 'active' }).limit(3),
      // User data
      User.findById(req.user._id)
    ]);

    const currentMonth = monthlyEmission[0]?.total || 0;
    const lastMonth = lastMonthEmission[0]?.total || 0;
    const monthlyChange = lastMonth > 0 ? ((currentMonth - lastMonth) / lastMonth) * 100 : 0;

    // Global average is ~800 kg CO2 per month per person
    const globalAverage = 800;
    const comparisonToAverage = ((currentMonth - globalAverage) / globalAverage) * 100;

    res.json({
      success: true,
      data: {
        summary: {
          monthlyEmission: Math.round(currentMonth * 100) / 100,
          lastMonthEmission: Math.round(lastMonth * 100) / 100,
          monthlyChange: Math.round(monthlyChange * 10) / 10,
          yearlyEmission: Math.round((yearlyEmission[0]?.total || 0) * 100) / 100,
          totalEmission: Math.round((totalEmission[0]?.total || 0) * 100) / 100,
          totalActivities: totalEmission[0]?.count || 0,
          monthlyTarget: user.monthlyTarget,
          targetProgress: Math.round((currentMonth / user.monthlyTarget) * 100),
          comparisonToAverage: Math.round(comparisonToAverage * 10) / 10,
          streak: user.streak
        },
        categoryBreakdown,
        recentActivities,
        activeGoals
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/trends - Monthly trend for past 12 months
router.get('/trends', protect, async (req, res) => {
  try {
    const now = new Date();
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const monthlyTrend = await Activity.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: twelveMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' }
          },
          total: { $sum: '$carbonEmission' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Category trends
    const categoryTrend = await Activity.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: twelveMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            category: '$category'
          },
          total: { $sum: '$carbonEmission' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Daily trend for current month
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const dailyTrend = await Activity.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: startOfMonth }
        }
      },
      {
        $group: {
          _id: { $dayOfMonth: '$date' },
          total: { $sum: '$carbonEmission' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        monthlyTrend,
        categoryTrend,
        dailyTrend
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/insights
router.get('/insights', protect, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const categoryData = await Activity.aggregate([
      { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
      { $group: { _id: '$category', total: { $sum: '$carbonEmission' } } },
      { $sort: { total: -1 } }
    ]);

    const insights = [];

    if (categoryData.length > 0) {
      const topCategory = categoryData[0];
      insights.push({
        type: 'warning',
        title: `High ${topCategory._id} emissions`,
        message: `Your ${topCategory._id} activities account for the most CO₂ this month (${Math.round(topCategory.total)} kg).`,
        action: `Consider reducing ${topCategory._id} related activities.`
      });
    }

    const user = await User.findById(req.user._id);
    const monthlyEmission = await Activity.aggregate([
      { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$carbonEmission' } } }
    ]);

    const current = monthlyEmission[0]?.total || 0;
    if (current < user.monthlyTarget * 0.5) {
      insights.push({
        type: 'success',
        title: 'Excellent progress!',
        message: `You're well below your monthly target. You've only emitted ${Math.round(current)} kg CO₂ of your ${user.monthlyTarget} kg target.`,
        action: 'Keep up the great work!'
      });
    } else if (current > user.monthlyTarget * 0.8) {
      insights.push({
        type: 'danger',
        title: 'Target at risk',
        message: `You've used ${Math.round((current / user.monthlyTarget) * 100)}% of your monthly carbon budget.`,
        action: 'Try to minimize high-emission activities for the rest of the month.'
      });
    }

    if (user.streak >= 7) {
      insights.push({
        type: 'info',
        title: `${user.streak}-day streak! 🔥`,
        message: 'You\'ve been consistently tracking your carbon footprint.',
        action: 'Keep the streak going!'
      });
    }

    res.json({ success: true, data: insights });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
