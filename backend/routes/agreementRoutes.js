const express = require('express');

const {
  createAgreement,
  getMyAgreements,
  getOwnerAgreements,
  updateAgreementStatus,
  saveAgreementSignature,
} = require('../controllers/agreementController');

const {
  downloadAgreementPdf,
} = require('../controllers/agreementPdfController');

const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/', authenticate, authorizeRoles('OWNER', 'ADMIN'), createAgreement);

router.get('/mine', authenticate, getMyAgreements);

router.get('/owner', authenticate, authorizeRoles('OWNER', 'ADMIN'), getOwnerAgreements);

router.get('/:id/pdf', authenticate, downloadAgreementPdf);

router.patch('/:id/status', authenticate, updateAgreementStatus);
router.post(
  '/:id/signature',
  authenticate,
  saveAgreementSignature
);

module.exports = router;