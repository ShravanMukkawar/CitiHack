const express = require('express');
const router = express.Router();
const studentController = require('../Controller/studentController');
const auth = require('../middleware/firebaseAuth');

// Create or update student profile (with resume upload)
router.post('/',studentController.createOrUpdateStudent);

// Resume upload with FastAPI analysis endpoint
router.post('/upload-and-analyze', studentController.uploadResume, studentController.uploadAndAnalyzeResume);

// Legacy resume-only upload endpoint
router.post('/upload', studentController.uploadResume, studentController.uploadResumeHandler);

// Get all students
router.get('/', async (req, res) => {
  try {
    const students = await require('../Models/student').find();
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// General applications endpoint for all students (fallback)
router.get('/applications', async (req, res) => {
  try {
    const Application = require('../Models/application');
    const applications = await Application.find().populate('jobId');
    res.json({ applications: applications || [] });
  } catch (err) {
    console.error('Error fetching all applications:', err);
    res.status(500).json({ error: 'Server error', applications: [] });
  }
});

// Get student by id
// Get student by firebaseUid
router.get('/:id', async (req, res) => {
  try {
    console.log(req.params.id)
    const student = await require('../Models/student').findOne({ firebaseUid: req.params.id });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get student's resume (redirect or serve file)
router.get('/:id/resume', studentController.getResume);

// Request verification (student)
router.post('/:id/request-verification', auth, studentController.requestVerification);

// Get verification status and rejection details by firebaseUid
// Route to get student verification status
router.get('/:id/verification-status', auth, studentController.getVerificationStatus);

// Route to get student applications
router.get('/:id/applications', auth, async (req, res) => {
  try {
    const firebaseUid = req.params.id;
    const Application = require('../Models/application');
    const applications = await Application.find({ studentId: firebaseUid }).populate('jobId');
    res.json({ applications: applications || [] });
  } catch (err) {
    console.error('Error fetching applications:', err);
    res.status(500).json({ error: 'Server error', applications: [] });
  }
});

module.exports = router;

// Update student by id
// Update student by firebaseUid
router.put('/:id', studentController.uploadResume, async (req, res) => {
  try {
    const student = await require('../Models/student').findOneAndUpdate(
      { firebaseUid: req.params.id },
      { ...req.body, resumeFile: req.file ? req.file.path : undefined },
      { new: true }
    );
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete student by id
router.delete('/:id', async (req, res) => {
  try {
    const student = await require('../Models/student').findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json({ message: 'Student deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
