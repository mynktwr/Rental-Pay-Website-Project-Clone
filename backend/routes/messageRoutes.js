const express = require('express');
const {
  sendMessage,
  getConversation,
  getConversations,
  getUnreadCount,
} = require('../controllers/messageController');

const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('OWNER', 'TENANT'));

router.get('/conversations', getConversations);
router.get('/unread-count', getUnreadCount);
router.get('/conversation/:propertyId/:userId', getConversation);
router.post('/:propertyId', sendMessage);

module.exports = router;