const express = require('express');
const router = express.Router();
const matchingController = require('../Controller/matchingController');
const verifyToken = require('../middleware/firebaseAuth');

// Calculate job matching score for a specific student and job
router.get('/calculate/:studentId/:jobId', verifyToken, matchingController.calculateJobMatchingScore);

// Get all matching scores for a student (with all available jobs)
router.get('/student/:studentId/scores', verifyToken, matchingController.getStudentMatchingScores);

// Get saved matching records for a student
router.get('/student/:studentId/saved', verifyToken, matchingController.getSavedMatches);

// Toggle bookmark for a job match
router.post('/student/:studentId/job/:jobId/bookmark', verifyToken, matchingController.toggleBookmark);

// Get bookmarked jobs for a student
router.get('/student/:studentId/bookmarks', verifyToken, matchingController.getBookmarkedJobs);

// Get top matching jobs for a student
router.get('/student/:studentId/top', verifyToken, matchingController.getTopMatches);

module.exports = router;
