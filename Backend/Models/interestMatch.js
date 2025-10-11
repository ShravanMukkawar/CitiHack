const mongoose = require('mongoose');

const interestMatchSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  matchedInterests: [String],
  score: { type: Number }, // Matching score
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('InterestMatch', interestMatchSchema);