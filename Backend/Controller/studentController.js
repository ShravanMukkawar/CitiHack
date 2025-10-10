const Student = require('../Models/student');
const multer = require('multer');
const path = require('path');

// Multer config for resume upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/resumes/');
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}_${file.originalname}`);
  }
});
const upload = multer({ storage });

// Create or update student profile
exports.createOrUpdateStudent = async (req, res) => {
  try {
    const { firebaseUid, email, name, university, resumeSkills, resumeInterests, githubData } = req.body;
    let student = await Student.findOne({ firebaseUid });
    if (student) {
      // Update existing student
      student.email = email;
      student.name = name;
      student.university = university;
      student.resumeSkills = resumeSkills;
      student.resumeInterests = resumeInterests;
      student.githubData = githubData;
      if (req.file) student.resumeFile = req.file.path;
      await student.save();
      return res.json({ message: 'Student updated', student });
    } else {
      // Create new student
      student = new Student({
        firebaseUid,
        email,
        name,
        university,
        resumeSkills,
        resumeInterests,
        githubData,
        resumeFile: req.file ? req.file.path : undefined
      });
      await student.save();
      return res.status(201).json({ message: 'Student created', student });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Multer middleware for resume upload
exports.uploadResume = upload.single('resume');
