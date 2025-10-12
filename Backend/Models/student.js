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
  resumeAnalysis: {
    fileHash: { type: String },
    skills: {
      totalSkillsFound: { type: Number },
      skillsByCategory: {
        type: Map,
        of: [{
          name: { type: String },
          category: { type: String },
          confidence: { type: Number },
          context: { type: String },
          level: { type: String },
          aliases: [String],
          related_skills: [String]
        }]
      },
      allSkills: [String],
      skillDensity: { type: Number },
      extractedAt: { type: Date }
    },
    interests: {
      technicalInterests: [{
        name: { type: String },
        category: { type: String },
        confidence: { type: Number },
        evidence: [String],
        depthLevel: { type: String }
      }],
      domainInterests: [{
        name: { type: String },
        industry: { type: String },
        confidence: { type: Number },
        evidence: [String],
        projectCount: { type: Number }
      }],
      projectAnalysis: [{
        name: { type: String },
        description: { type: String },
        technologies: [String],
        domain: { type: String },
        complexityScore: { type: Number },
        innovationScore: { type: Number },
        isPersonalProject: { type: Boolean },
        githubUrl: { type: String }
      }]
    },
    githubProfile: {
      username: { type: String },
      profileUrl: { type: String },
      repositories: [Object],
      totalRepos: { type: Number },
      totalStars: { type: Number },
      totalForks: { type: Number },
      languages: { type: Map, of: Number },
      topics: [String],
      bio: { type: String },
      updatedAt: { type: Date }
    },
    analyzedAt: { type: Date }
  },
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