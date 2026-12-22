const express = require('express');

const {
  createAgreement,
  getMyAgreements,
  getOwnerAgreements,
  updateAgreementStatus,
} = require('../controllers/agreementController');

const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/', authenticate, authorizeRoles('OWNER', 'ADMIN'), createAgreement);

router.get('/mine', authenticate, getMyAgreements);

router.get('/owner', authenticate, authorizeRoles('OWNER', 'ADMIN'), getOwnerAgreements);

router.patch('/:id/status', authenticate, updateAgreementStatus);

module.exports = router;