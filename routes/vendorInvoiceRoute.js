const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/vendorInvoiceControl');

router.post('/vendor-invoice/submit', ctrl.uploadMiddleware, ctrl.submitVendorInvoice);
router.get('/vendor-invoice/all', ctrl.getAllVendorInvoices);
router.patch('/vendor-invoice/:id/status', ctrl.updateStatus);
router.get('/vendor-invoice/:id/pdf', ctrl.getPdf);

module.exports = router;
