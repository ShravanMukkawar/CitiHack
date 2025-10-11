const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'Recruiter', required: true },
  title: { type: String, required: true },
  description: { type: String },
  skillsRequired: [String],
  interestsRequired: [String],
  location: { type: String },
  salaryRange: { type: String },
  employmentType: { type: String, enum: ['Full-time', 'Part-time', 'Internship', 'Contract'] },
  verified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Job', jobSchema);