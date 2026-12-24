const express = require('express');
const router = express.Router();

const {
  createTicket,
  getMyTickets,
  getAllTickets,
  updateTicket,
  getReplies,
  addReply,
} = require('../controllers/supportController');

const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Tenant / Owner: Create support ticket
router.post('/', authenticate, createTicket);

// Tenant / Owner: View own tickets
router.get('/my', authenticate, getMyTickets);

// Admin: View all support tickets
router.get(
  '/admin/all',
  authenticate,
  authorizeRoles('ADMIN'),
  getAllTickets
);

// Admin: Update ticket status
router.patch(
  '/admin/:id',
  authenticate,
  authorizeRoles('ADMIN'),
  updateTicket
);

// User / Owner / Admin: View conversation
router.get('/:id/replies', authenticate, getReplies);

// User / Owner / Admin: Send reply
router.post('/:id/replies', authenticate, addReply);

module.exports = router;