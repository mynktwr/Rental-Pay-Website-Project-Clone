const express = require('express');

const {
  getProfile,
  updateProfile,
  getTenants,
} = require('../controllers/userController');

const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

// User Profile
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);

// Registered Tenant List (Only Owner and Admin)
router.get(
  '/tenants',
  authenticate,
  authorizeRoles('OWNER', 'ADMIN'),
  getTenants
);

module.exports = router;