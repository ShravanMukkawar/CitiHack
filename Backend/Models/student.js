const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true }, // Firebase user id
  email: { type: String, required: true, unique: true },
  name: { type: String },
  cgpa: { type: Number },
  verified: { type: Boolean, default: false },
  university: { type: String },
  resumeSkills: [String], // Array of skills from resume
  resumeInterests: [String], // Array of interests from resume
  githubData: { type: Object }, // Store GitHub data as JSON
  matches: {
    skillMatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SkillMatch' }],
    interestMatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InterestMatch' }]
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Student', studentSchema);