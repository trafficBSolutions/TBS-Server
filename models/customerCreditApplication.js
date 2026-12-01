const mongoose = require('mongoose');

const customerCreditApplicationSchema = new mongoose.Schema({
  companyName:     { type: String, required: true },
  contactName:     { type: String, required: true },
  email:           { type: String, required: true },
  phone:           { type: String, required: true },
  address:         { type: String, default: '' },
  city:            { type: String, default: '' },
  state:           { type: String, default: '' },
  zip:             { type: String, default: '' },
  businessType:    { type: String, default: '' },
  yearsInBusiness: { type: String, default: '' },
  taxId:           { type: String, default: '' },
  creditAmount:    { type: String, default: '' },
  paymentTerms:    { type: String, default: '' },
  message:         { type: String, default: '' },
  submittedAt:     { type: Date, default: Date.now }
});

module.exports = mongoose.model('CustomerCreditApplication', customerCreditApplicationSchema);
