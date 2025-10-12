const express = require('express');
const router = express.Router();
const recruiterController = require('../Controller/recruiterController');

// Create recruiter
router.post('/', recruiterController.createRecruiter);

// Get all recruiters
router.get('/', recruiterController.getAllRecruiters);

// Get recruiter by firebaseUid
router.get('/uid/:uid', recruiterController.getRecruiterByUid);

// Get recruiters for a university (by TPO uid/id or university name)
router.get('/university/:id', recruiterController.getRecruitersByUniversity);

// Get recruiter by id
router.get('/:id', recruiterController.getRecruiterById);

// Update recruiter by id
router.put('/:id', recruiterController.updateRecruiter);

// Delete recruiter by id
router.delete('/:id', recruiterController.deleteRecruiter);

module.exports = router;
