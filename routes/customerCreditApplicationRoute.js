const express = require('express');
const router = express.Router();
const { submitCustomerCreditApplication, getCustomerCreditApplications } = require('../controllers/customerCreditApplicationControl');

router.post('/customer-credit-application', submitCustomerCreditApplication);
router.get('/customer-credit-applications', getCustomerCreditApplications);

module.exports = router;
