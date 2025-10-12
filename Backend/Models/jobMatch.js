const mongoose = require('mongoose');

const jobMatchSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  
  // Overall scores
  totalScore: { type: Number, required: true },
  skillsScore: { type: Number, required: true },
  interestsScore: { type: Number, required: true },
  embeddingsScore: { type: Number, default: 0 },
  
  // Matching details
  skillMatches: [{
    jobSkill: String,
    studentSkill: String,
    similarity: Number,
    score: Number
  }],
  
  interestMatches: [{
    jobInterest: String,
    studentInterest: String,
    similarity: Number,
    score: Number
  }],
  
  // Summary statistics
  summary: {
    skillsMatched: Number,
    totalSkillsRequired: Number,
    interestsMatched: Number,
    totalInterestsRequired: Number
  },
  
  // Scoring weights used
  weights: {
    skills: { type: Number, default: 0.5 },
    interests: { type: Number, default: 0.3 },
    embeddings: { type: Number, default: 0.2 }
  },
  
  // Status
  isBookmarked: { type: Boolean, default: false },
  appliedDate: { type: Date },
  
  // Metadata
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Index for efficient queries
jobMatchSchema.index({ student: 1, totalScore: -1 });
jobMatchSchema.index({ student: 1, job: 1 }, { unique: true });

module.exports = mongoose.model('JobMatch', jobMatchSchema);
