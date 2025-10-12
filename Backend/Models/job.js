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
  // Branch/department eligibility (e.g., ["CSE", "IT", "ECE"]) - jobs can be open to multiple branches
  eligibleBranches: [{ type: String }],
  // Legacy field for backward compatibility
  branch: { type: String },
  // Which university this job is targeted at (optional)
  targetUniversity: { type: String },
  // Jobs start pending approval by default; university will approve/reject
  pendingApproval: { type: Boolean, default: true },
  // Rejection info for TPO decisions
  rejectionReason: { type: String },
  rejectedAt: { type: Date },
  rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'TPO' },
  // Approval info for TPO decisions
  approvedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'TPO' },
  // Optional URL to a job description PDF stored externally (Dropbox or local)
  jobDescriptionFile: { type: String },
  // Job description analysis results from server.py
  jobAnalysis: {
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
    analyzedAt: { type: Date }
  },
  matches: {
    skillMatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SkillMatch' }],
    interestMatches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InterestMatch' }]
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Job', jobSchema);