const express = require('express');

const {
  createDonation,
  getDonations,
  getDonationReport,
  getStudentDonationList,
} = require('../controllers/donationController');

const {
  authenticate,
  optionalAuth,
} = require('../middleware/authMiddleware');

const router = express.Router();

// Admin authorization
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      message: 'Admin access required.',
    });
  }

  next();
}

// Public donation listing
router.get('/', getDonations);

// Create donation
router.post('/', optionalAuth, createDonation);

// Admin donation reports
router.get(
  '/admin/report',
  authenticate,
  requireAdmin,
  getDonationReport
);

// Admin student-wise donation list
router.get(
  '/admin/student-list',
  authenticate,
  requireAdmin,
  getStudentDonationList
);

module.exports = router;