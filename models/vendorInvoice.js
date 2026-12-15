const mongoose = require('mongoose');

const vendorInvoiceSchema = new mongoose.Schema({
  vendorName:    { type: String, required: true },
  vendorEmail:   { type: String, required: true },
  vendorPhone:   { type: String },
  invoiceNumber: { type: String },
  invoiceDate:   { type: Date },
  dueDate:       { type: Date },
  amount:        { type: Number, required: true },
  description:   { type: String },
  status:        { type: String, enum: ['pending', 'approved', 'paid', 'rejected'], default: 'pending' },
  pdfData:       { type: Buffer },
  pdfName:       { type: String },
}, { timestamps: true });

module.exports = mongoose.model('VendorInvoice', vendorInvoiceSchema);
