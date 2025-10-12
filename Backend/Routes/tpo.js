const express = require('express');
const router = express.Router();
const tpoController = require('../Controller/tpoController');
const firebaseAuth = require('../middleware/firebaseAuth');
const { validateRejection } = require('../middleware/validation');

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

// List verification requests for this TPO (all students from university)
router.get('/:id/verification-requests', firebaseAuth, tpoController.listVerificationRequests);

// Get only students pending verification
router.get('/:id/pending-verification', firebaseAuth, tpoController.getPendingVerificationStudents);

// Get all students from this TPO's university (for placement tracking)
router.get('/:id/all-students', firebaseAuth, tpoController.getAllUniversityStudents);

// Approve a student's verification
router.post('/:id/approve-verification', firebaseAuth, tpoController.approveVerification);

// Reject a student's verification (with validation)
router.post('/:id/reject-verification', firebaseAuth, validateRejection, tpoController.rejectVerification);

// Get placement statistics and trends
router.get('/:id/placement-stats', firebaseAuth, tpoController.getPlacementStats);

// Get detailed student placement data
router.get('/:id/student-placement-data', firebaseAuth, tpoController.getStudentPlacementData);

// Route to update student placement status
router.put('/:id/students/:studentId/placement', firebaseAuth, tpoController.updateStudentPlacement);

// Route to get rejection statistics
router.get('/:id/rejection-stats', firebaseAuth, tpoController.getRejectionStats);

// Job verification routes
// Get pending jobs for verification
router.get('/:id/pending-jobs', firebaseAuth, tpoController.getPendingJobs);

// Get all jobs for TPO dashboard
router.get('/:id/jobs', firebaseAuth, tpoController.getAllJobsForTPO);

// Approve a job
router.post('/:id/jobs/:jobId/approve', firebaseAuth, tpoController.approveJob);

// Reject a job with remark
router.post('/:id/jobs/:jobId/reject', firebaseAuth, tpoController.rejectJob);

module.exports = router;
