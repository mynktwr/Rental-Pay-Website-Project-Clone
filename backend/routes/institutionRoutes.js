const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/authMiddleware');
const upload = require('../middleware/institutionUpload');

const {
  registerInstitution,
  getApprovedInstitutions,
  getPendingInstitutions,
  getAllInstitutions,
  approveInstitution,
  rejectInstitution,
    downloadInstitutionDocument,
    deleteInstitution
} = require('../controllers/institutionController');

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      message: 'Admin access required.',
    });
  }

  next();
}

// Public listing: approved institutions only
router.get('/approved', getApprovedInstitutions);

// Institution applicant registration
router.post(
  '/',
  authenticate,
  upload.single('document'),
  registerInstitution
);

// Admin verification routes
router.get('/admin/pending', authenticate, requireAdmin, getPendingInstitutions);
router.get('/admin/all', authenticate, requireAdmin, getAllInstitutions);

router.patch('/:id/approve', authenticate, requireAdmin, approveInstitution);
router.patch('/:id/reject', authenticate, requireAdmin, rejectInstitution);
router.get(
  '/admin/:id/document',
  authenticate,
  requireAdmin,
  downloadInstitutionDocument
);
// Admin delete institution
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  deleteInstitution
);
module.exports = router;