const express = require('express');
const router = express.Router();
const applicationController = require('../Controller/applicationController');

// Student applies to a job
router.post('/', applicationController.createApplication);

// Get applications by student ID
router.get('/student/:studentId', applicationController.getApplicationsByStudent);

// Get applications by job ID (for recruiters)
router.get('/job/:jobId', applicationController.getApplicationsByJob);

// Get all applications for a recruiter's jobs
router.get('/recruiter/:recruiterId', applicationController.getApplicationsByRecruiter);

// Update application status (by recruiter)
router.patch('/:applicationId/status', applicationController.updateApplicationStatus);

// Get application details by ID
router.get('/:applicationId', applicationController.getApplicationById);

module.exports = router;
