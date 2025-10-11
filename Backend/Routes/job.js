const express = require('express');
const router = express.Router();
const jobController = require('../Controller/jobController');

// Create job (recruiter)
router.post('/', jobController.createJob);

// List pending jobs for a TPO (by tpo id or firebaseUid)
router.get('/pending/:id', jobController.listPendingJobsForTPO);

// Approve job
router.post('/:id/approve', jobController.approveJob);

// Reject job
router.post('/:id/reject', jobController.rejectJob);

module.exports = router;
