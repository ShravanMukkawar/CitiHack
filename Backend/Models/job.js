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
  // Whether a university/TPO has approved this job posting
  verified: { type: Boolean, default: false },
  // Branch/department eligibility (e.g., Computer Science, Electronics)
  branch: { type: String },
  // Which university this job is targeted at (optional)
  targetUniversity: { type: String },
  // Jobs start pending approval by default; university will approve/reject
  pendingApproval: { type: Boolean, default: true },
  // Rejection info for TPO decisions
  rejectionReason: { type: String },
  rejectedAt: { type: Date },
  // Optional URL to a job description PDF stored externally (Dropbox or local)
  jobDescriptionFile: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Job', jobSchema);