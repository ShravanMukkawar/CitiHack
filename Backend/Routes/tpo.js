const express = require('express');
const router = express.Router();
const tpoController = require('../Controller/tpoController');
const firebaseAuth = require('../middleware/firebaseAuth');

// Create university TPO (accepts Authorization: Bearer <Firebase ID token>)
router.post('/', firebaseAuth, tpoController.createTPO);

// Get all TPOs
router.get('/', tpoController.getAllTPOs);

// Get TPO by id
router.get('/:id', tpoController.getTPOById);

// Update TPO by id
router.put('/:id', tpoController.updateTPO);

// Delete TPO by id
router.delete('/:id', tpoController.deleteTPO);

// List verification requests for this TPO
router.get('/:id/verification-requests', tpoController.listVerificationRequests);

// Approve a student's verification
router.post('/:id/approve-verification', tpoController.approveVerification);

// Reject a student's verification
router.post('/:id/reject-verification', tpoController.rejectVerification);

module.exports = router;
