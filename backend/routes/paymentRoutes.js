const express = require('express');

const {
  createPayment,
  completeDemoPayment,
  getMyPayments,
  getOwnerPayments,
  getAllPayments
} = require('../controllers/paymentController');

const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticate, createPayment);
router.get('/my', authenticate, getMyPayments);
router.get('/owner', authenticate, getOwnerPayments);
router.get('/all', authenticate, getAllPayments);
router.patch('/:id/complete', authenticate, completeDemoPayment);

module.exports = router;