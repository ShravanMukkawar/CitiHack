const express = require('express');
const router = express.Router();
const jobController = require('../Controller/jobController');

// Create job (recruiter) - original version
router.post('/', jobController.createJob);

// Create job with integrated analysis (enhanced version)
router.post('/create-with-analysis', jobController.createJobWithAnalysis);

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

// NEW: Job description analysis endpoints
// Upload and analyze job description file
router.post('/analyze-file', jobController.uploadJobFile, jobController.uploadAndAnalyzeJobDescription);

// Analyze job description from text (no file upload)
router.post('/analyze-text', jobController.analyzeJobDescriptionText);

// Update existing job skills with new analysis
router.post('/update-skills', jobController.uploadJobFile, jobController.updateJobSkills);

// Sync job analysis to MongoDB
router.post('/sync-analysis/:jobId', jobController.syncJobAnalysis);

module.exports = router;
