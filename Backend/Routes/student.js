const express = require('express');
const router = express.Router();
const studentController = require('../Controller/studentController');

// Create or update student profile (with resume upload)
router.post('/',studentController.createOrUpdateStudent);

// Resume-only upload endpoint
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
router.post('/:id/request-verification', studentController.requestVerification);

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
