const mongoose = require('mongoose');

const tradeRefSchema = new mongoose.Schema({
  companyName:  { type: String, default: '' },
  contactName:  { type: String, default: '' },
  phone:        { type: String, default: '' },
  email:        { type: String, default: '' },
}, { _id: false });

const customerCreditApplicationSchema = new mongoose.Schema({
  // 01 Company Information
  companyName:          { type: String, required: true },
  dba:                  { type: String, default: '' },
  address:              { type: String, default: '' },
  city:                 { type: String, default: '' },
  state:                { type: String, default: '' },
  zip:                  { type: String, default: '' },
  mainPhone:            { type: String, default: '' },
  companyEmail:         { type: String, required: true },
  primaryContact:       { type: String, required: true },
  primaryContactTitle:  { type: String, default: '' },
  primaryContactPhone:  { type: String, default: '' },
  primaryContactEmail:  { type: String, default: '' },
  businessType:         { type: String, default: '' },
  yearsInBusiness:      { type: String, default: '' },

  // 02 Accounts Payable
  apContactName:        { type: String, default: '' },
  apDirectPhone:        { type: String, default: '' },
  invoiceEmail:         { type: String, default: '' },
  alternateEmail:       { type: String, default: '' },
  poRequired:           { type: String, default: '' }, // 'Yes' | 'No'
  creditLimit:          { type: String, default: '' },
  billingInstructions:  { type: String, default: '' },

  // 03 Trade Credit References
  references: { type: [tradeRefSchema], default: [{}, {}, {}] },

  // 04 Preferred Payment Method
  paymentMethod:        { type: String, default: '' }, // 'Check' | 'Card' | 'ACH'

  // 05 ACH Banking Information
  bankName:             { type: String, default: '' },
  accountHolderName:    { type: String, default: '' },
  abaRouting:           { type: String, default: '' },
  accountNumber:        { type: String, default: '' },
  accountType:          { type: String, default: '' }, // 'Checking' | 'Savings'
  bankContact:          { type: String, default: '' },

  // 06 Documentation
  w9Attached:           { type: Boolean, default: false },

  // 07 Agreement
  authorizedRepName:    { type: String, default: '' },
  authorizedRepTitle:   { type: String, default: '' },

  submittedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CustomerCreditApplication', customerCreditApplicationSchema);
