const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  status: { 
    type: String, 
    enum: ['applied', 'reviewed', 'shortlisted', 'interviewed', 'accepted', 'rejected', 'placed'], 
    default: 'applied' 
  },
  appliedAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date },
  shortlistedAt: { type: Date },
  interviewedAt: { type: Date },
  resultAt: { type: Date }, // When final result was declared
  remarks: { type: String } // Additional remarks from recruiter
});

module.exports = mongoose.model('Application', applicationSchema);