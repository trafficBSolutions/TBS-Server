const express = require('express');
const router = express.Router();
const multer = require('multer');
const { submitCustomerCreditApplication, getCustomerCreditApplications } = require('../controllers/customerCreditApplicationControl');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/customer-credit-application', upload.single('w9'), submitCustomerCreditApplication);
router.get('/customer-credit-applications', getCustomerCreditApplications);

module.exports = router;
