const express = require('express');
const router = express.Router();
const jobController = require('../Controller/jobController');

// Create job (recruiter)
router.post('/', jobController.createJob);

// List pending jobs for a TPO (by tpo id or firebaseUid)
router.get('/pending/:id', jobController.listPendingJobsForTPO);

// List approved jobs visible to a university (by tpo id or firebaseUid)
router.get('/university/:id', jobController.listJobsForUniversity);

// Get approved jobs for students (optionally filtered by university)
router.get('/approved/:university', jobController.getApprovedJobs);

// Get approved jobs for student by branch and university
router.get('/approved/:university/branch/:branch', jobController.getApprovedJobsByBranch);

// Get jobs by recruiter ID
router.get('/recruiter/:recruiterId', jobController.getJobsByRecruiter);

// Update job (recruiter)
router.put('/:id', jobController.updateJob);

// Approve job
router.post('/:id/approve', jobController.approveJob);

// Reject job
router.post('/:id/reject', jobController.rejectJob);

// Delete job (recruiter)
router.delete('/:id', jobController.deleteJob);

module.exports = router;
