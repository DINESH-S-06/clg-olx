const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Product = require('../models/Product');
const Report = require('../models/Report');
const auth = require('../middleware/auth');

// Middleware ensuring authenticated user has admin privileges
const requireAdmin = async (req, res, next) => {
  try {
    const userId = (req.user && (req.user.id || req.user._id))?.toString();
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    const adminUser = await User.findById(userId);
    if (!adminUser || adminUser.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Campus Admin / Moderator role required.',
      });
    }
    req.adminUser = adminUser;
    next();
  } catch (error) {
    console.error('Admin auth error:', error);
    return res.status(500).json({ success: false, message: 'Server error verifying admin access.' });
  }
};

// @route   GET /api/admin/dashboard
// @desc    Get live stats, reports queue, all listings, and users for admin monitoring
// @access  Private (Admin only)
router.get('/dashboard', auth, requireAdmin, async (req, res) => {
  try {
    const [users, products, reports] = await Promise.all([
      User.find({}).select('-password').sort({ createdAt: -1 }),
      Product.find({})
        .populate('seller', 'name email role hostelBlock isVerifiedStudent')
        .sort({ createdAt: -1 }),
      Report.find({})
        .populate('product', 'title price category condition imageUrl isSold')
        .populate('reportedBy', 'name email role')
        .sort({ createdAt: -1 }),
    ]);

    const stats = {
      totalUsers: users.length,
      verifiedUsers: users.filter((u) => u.isVerifiedStudent !== false).length,
      activeProducts: products.filter((p) => !p.isSold).length,
      soldProducts: products.filter((p) => p.isSold).length,
      pendingReports: reports.filter((r) => r.status === 'pending').length,
      totalReports: reports.length,
    };

    return res.status(200).json({
      success: true,
      stats,
      reports,
      products,
      users,
    });
  } catch (error) {
    console.error('Admin dashboard fetch error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load admin dashboard data.',
      error: error.message,
    });
  }
});

// @route   PATCH /api/admin/reports/:id
// @desc    Update report status (reviewed, resolved, dismissed, pending)
// @access  Private (Admin only)
router.patch('/reports/:id', auth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'reviewed', 'resolved', 'dismissed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report status value.',
      });
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    return res.status(200).json({
      success: true,
      message: `Report marked as ${status}.`,
      report,
    });
  } catch (error) {
    console.error('Update report status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update report status.' });
  }
});

// @route   DELETE /api/admin/products/:id
// @desc    Admin deletes a violating/reported product and resolves related reports
// @access  Private (Admin only)
router.delete('/products/:id', auth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product listing not found.' });
    }

    await Product.findByIdAndDelete(req.params.id);
    await Report.updateMany(
      { product: req.params.id, status: { $in: ['pending', 'reviewed'] } },
      { status: 'resolved' }
    );

    return res.status(200).json({
      success: true,
      message: 'Listing removed by Campus Admin and open reports resolved.',
    });
  } catch (error) {
    console.error('Admin delete product error:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove listing.' });
  }
});

// @route   PATCH /api/admin/users/:id/verify
// @desc    Admin toggles user verification status (suspend / restore posting rights)
// @access  Private (Admin only)
router.patch('/users/:id/verify', auth, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot revoke verification for an admin account.',
      });
    }

    user.isVerifiedStudent = !user.isVerifiedStudent;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `${user.name} is now ${user.isVerifiedStudent ? 'Verified' : 'Suspended'}.`,
      user,
    });
  } catch (error) {
    console.error('Admin toggle verify error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update user verification.' });
  }
});

module.exports = router;
