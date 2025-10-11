const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true }, // Firebase user id
  email: { type: String, required: true, unique: true },
  name: { type: String },
  phone: { type: String }, // Phone number
  linkedInId: { type: String },
  githubId: { type: String },
  cgpa: { type: Number },
  university: { type: String },
  branch: { type: String }, // e.g., CSE, ECE, MECH, IT, CIVIL
  year: { type: Number }, // Graduation year
  verified: { type: Boolean, default: false },
  pendingVerification: { type: Boolean, default: false },
  verificationRequestedAt: { type: Date },
  rejected: { type: Boolean, default: false },
  rejectionReason: { type: String },
  rejectedAt: { type: Date },
  resumeFile: { type: String }, // URL or local path to resume
  resumeSkills: [String], // Array of skills from resume
  resumeInterests: [String], // Array of interests from resume
  githubData: { type: Object }, // Store GitHub data as JSON
  matches: {
    skillMatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SkillMatch' }],
    interestMatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InterestMatch' }]
  },
  // Placement-related fields
  placementStatus: { 
    type: String, 
    enum: ['Not Placed', 'In Process', 'Placed'], 
    default: 'Not Placed' 
  },
  placedAt: { type: Date }, // Date when student got placed
  placedCompany: { type: String }, // Company name where student got placed
  placedPackage: { type: String }, // Package/salary
  placedPosition: { type: String }, // Job position/title
  applications: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Application' }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Student', studentSchema);