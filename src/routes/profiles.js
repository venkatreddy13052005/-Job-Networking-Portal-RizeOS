import express from 'express';
import { query, validationResult } from 'express-validator';
import User from '../models/User.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/* ===========================
   Specific / Static Routes
=========================== */

// @desc    Search users by skills
// @route   GET /api/profiles/search
// @access  Public
router.get('/search', optionalAuth, [
  query('skills').optional().isArray().withMessage('Skills must be an array'),
  query('location').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Location must be between 2 and 100 characters'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { skills, location, page = 1, limit = 10 } = req.query;
    const filter = { isActive: true };

    if (skills && skills.length > 0) filter.skills = { $in: skills.map(skill => skill.toLowerCase()) };
    if (location) filter.location = { $regex: location, $options: 'i' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const users = await User.find(filter).select('-password -email').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: {
        users: users.map(user => user.publicProfile),
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
      }
    });
  } catch (error) {
    console.error('Search profiles error:', error);
    res.status(500).json({ success: false, message: 'Server error while searching profiles' });
  }
});

// @desc    Get trending skills
// @route   GET /api/profiles/trending-skills
// @access  Public
router.get('/trending-skills', async (req, res) => {
  try {
    const skillStats = await User.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$skills' },
      { $group: { _id: '$skills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    const trendingSkills = skillStats.map(stat => ({ skill: stat._id, count: stat.count }));

    res.json({ success: true, data: { trendingSkills } });
  } catch (error) {
    console.error('Get trending skills error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching trending skills' });
  }
});

// @desc    Get user connections (similar skills)
// @route   GET /api/profiles/connections
// @access  Private
router.get('/connections', protect, [
  query('limit').optional().isInt({ min: 1, max: 20 }).withMessage('Limit must be between 1 and 20')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { limit = 10 } = req.query;
    const user = await User.findById(req.user._id);

    if (!user.skills || user.skills.length === 0) {
      return res.json({ success: true, data: { connections: [], message: 'No skills found in profile' } });
    }

    const connections = await User.find({ _id: { $ne: user._id }, isActive: true, skills: { $in: user.skills } })
      .select('-password -email')
      .limit(parseInt(limit));

    const connectionsWithOverlap = connections.map(connection => {
      const skillOverlap = connection.skills.filter(skill => user.skills.includes(skill)).length;
      return { ...connection.publicProfile, skillOverlap, overlapPercentage: Math.round((skillOverlap / user.skills.length) * 100) };
    });

    connectionsWithOverlap.sort((a, b) => b.skillOverlap - a.skillOverlap);

    res.json({ success: true, data: { connections: connectionsWithOverlap } });
  } catch (error) {
    console.error('Get connections error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching connections' });
  }
});

// @desc    Recommended connections (alias for /connections)
// @route   GET /api/profiles/recommended-connections
// @access  Private
router.get('/recommended-connections', protect, async (req, res) => {
  // Just reuse the /connections logic
  req.query.limit = req.query.limit || 10; // default limit
  return router.handle(req, res, () => {}); // delegate to /connections logic
});

/* ===========================
   Dynamic Route (user by ID)
   Always at the end
=========================== */

// @desc    Get user profile by ID
// @route   GET /api/profiles/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -email').populate('stats');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (!user.isActive) return res.status(404).json({ success: false, message: 'User profile not available' });

    res.json({ success: true, data: { profile: user.publicProfile } });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching profile' });
  }
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Update only allowed fields
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.bio) updates.bio = req.body.bio;
    if (Array.isArray(req.body.skills)) updates.skills = req.body.skills.map(s => s.toLowerCase());
    if (req.body.location) updates.location = req.body.location;

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    });

    res.json({ success: true, data: updatedUser.publicProfile });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// @desc    Update user profile
// @route   PUT /api/profiles/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Only allow updating your own profile
    if (user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to update this profile' });
    }

    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.bio) updates.bio = req.body.bio;
    if (req.body.location) updates.location = req.body.location;
    if (Array.isArray(req.body.skills)) updates.skills = req.body.skills.map(s => s.toLowerCase());

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, data: updatedUser.publicProfile });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});



export default router;
