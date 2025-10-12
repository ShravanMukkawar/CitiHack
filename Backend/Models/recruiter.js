const mongoose = require('mongoose');

const recruiterSchema = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  name: { type: String },
  company: { type: String },
  jobPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],
  verified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Recruiter', recruiterSchema);