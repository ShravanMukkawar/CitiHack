const mongoose = require('mongoose');

const ontologySchema = new mongoose.Schema({
  type: { type: String, enum: ['skill', 'interest'], required: true },
  data: { type: Object, required: true }, // JSON structure for ontology
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Ontology', ontologySchema);