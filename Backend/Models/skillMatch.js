const mongoose = require('mongoose');

const skillMatchSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  matchedSkills: [String],
  score: { type: Number }, // Matching score
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SkillMatch', skillMatchSchema);