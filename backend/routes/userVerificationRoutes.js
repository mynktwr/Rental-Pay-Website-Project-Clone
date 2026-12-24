const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/authMiddleware');
const upload = require('../middleware/userVerificationUpload');

const {
  submitVerification,
  getMyVerification,
  getPendingVerifications,
  getAllVerifications,
  downloadVerificationDocument,
  approveVerification,
  rejectVerification,
} = require('../controllers/userVerificationController');

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      message: 'Admin access required.',
    });
  }

  next();
}

function requireOwnerOrTenant(req, res, next) {
  if (!req.user || !['OWNER', 'TENANT'].includes(req.user.role)) {
    return res.status(403).json({
      message: 'Owner or Tenant access required.',
    });
  }

  next();
}

// User routes
router.get(
  '/my',
  authenticate,
  requireOwnerOrTenant,
  getMyVerification
);

router.post(
  '/my/document',
  authenticate,
  requireOwnerOrTenant,
  upload.single('document'),
  submitVerification
);

// Admin routes
router.get(
  '/admin/pending',
  authenticate,
  requireAdmin,
  getPendingVerifications
);

router.get(
  '/admin/all',
  authenticate,
  requireAdmin,
  getAllVerifications
);

router.get(
  '/admin/:id/document',
  authenticate,
  requireAdmin,
  downloadVerificationDocument
);

router.patch(
  '/:id/approve',
  authenticate,
  requireAdmin,
  approveVerification
);

router.patch(
  '/:id/reject',
  authenticate,
  requireAdmin,
  rejectVerification
);

module.exports = router;