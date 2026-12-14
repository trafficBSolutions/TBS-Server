const mongoose = require('mongoose');

const SafetyProgramAckSchema = new mongoose.Schema({
  firstName:  { type: String, required: true },
  lastName:   { type: String, required: true },
  safetyChecks: { type: Object, required: true },
  anyResponse: { type: String, default: '' },
  signature:  { type: String },
  signedAt:   { type: Date, default: Date.now },
  programVersion: { type: String, default: '2027-01-01' },
});

module.exports = mongoose.model('SafetyProgramAck', SafetyProgramAckSchema);
