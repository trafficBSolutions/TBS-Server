const express = require('express');
const router = express.Router();
const { submitCustomerCreditApplication } = require('../controllers/customerCreditApplicationControl');

router.post('/customer-credit-application', submitCustomerCreditApplication);

module.exports = router;
