const CustomerCreditApplication = require('../models/customerCreditApplication');
const { transporter7 } = require('../utils/emailConfig'); // trafficandbarriersolutions.ap@gmail.com

const apEmail  = 'trafficandbarriersolutions.ap@gmail.com';
const bcc1     = 'tbsolutions1995@gmail.com';
const bcc2     = 'tbsolutions1999@gmail.com';

const submitCustomerCreditApplication = async (req, res) => {
  try {
    const {
      companyName, contactName, email, phone,
      address, city, state, zip,
      businessType, yearsInBusiness, taxId,
      creditAmount, paymentTerms, message
    } = req.body;

    if (!companyName || !contactName || !email || !phone) {
      return res.status(400).json({ error: 'Company name, contact name, email, and phone are required.' });
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }

    const newApp = await CustomerCreditApplication.create({
      companyName, contactName, email, phone,
      address, city, state, zip,
      businessType, yearsInBusiness, taxId,
      creditAmount, paymentTerms, message
    });

    const internalHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#17365D;border-radius:6px;padding:14px 20px;margin-bottom:20px;">
      <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo%20White.svg" alt="TBS" width="120" style="display:block;margin-bottom:8px;" />
      <div style="color:#fff;font-size:18px;font-weight:800;">NEW CUSTOMER & CREDIT APPLICATION</div>
      <div style="color:rgba(255,255,255,0.85);font-size:14px;margin-top:4px;">${companyName} — ${contactName}</div>
    </div>
    <h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Company Information</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;width:40%;">Company Name</td><td style="padding:6px 10px;border:1px solid #ddd;">${companyName}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Contact Name</td><td style="padding:6px 10px;border:1px solid #ddd;">${contactName}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:6px 10px;border:1px solid #ddd;">${email}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Phone</td><td style="padding:6px 10px;border:1px solid #ddd;">${phone}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Address</td><td style="padding:6px 10px;border:1px solid #ddd;">${address || '—'}, ${city || '—'}, ${state || '—'} ${zip || '—'}</td></tr>
    </table>
    <h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Business Details</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;width:40%;">Business Type</td><td style="padding:6px 10px;border:1px solid #ddd;">${businessType || '—'}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Years in Business</td><td style="padding:6px 10px;border:1px solid #ddd;">${yearsInBusiness || '—'}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Federal Tax ID / EIN</td><td style="padding:6px 10px;border:1px solid #ddd;">${taxId || '—'}</td></tr>
    </table>
    <h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Credit Request</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;width:40%;">Requested Credit Amount</td><td style="padding:6px 10px;border:1px solid #ddd;">${creditAmount || '—'}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Preferred Payment Terms</td><td style="padding:6px 10px;border:1px solid #ddd;">${paymentTerms || '—'}</td></tr>
    </table>
    ${message ? `<h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Additional Notes</h3><p style="font-size:13px;margin-bottom:20px;">${message}</p>` : ''}
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;font-size:12px;">
      <p style="margin:4px 0;font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p style="margin:4px 0;">723 N Wall St, Calhoun, GA 30701</p>
      <p style="margin:4px 0;"><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
    </div>
  </div>
</body>
</html>`;

    const confirmationHtml = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#17365D;border-radius:6px;padding:14px 20px;margin-bottom:20px;">
      <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo%20White.svg" alt="TBS" width="120" style="display:block;margin-bottom:8px;" />
      <div style="color:#fff;font-size:18px;font-weight:800;">APPLICATION RECEIVED</div>
    </div>
    <p style="font-size:14px;">Dear <strong>${contactName}</strong>,</p>
    <p style="font-size:14px;">Thank you for submitting a New Customer &amp; Credit Application for <strong>${companyName}</strong>. We have received your application and will review it shortly.</p>
    <p style="font-size:14px;">If you have any questions, please contact us at <a href="mailto:trafficandbarriersolutions.ap@gmail.com">trafficandbarriersolutions.ap@gmail.com</a> or call <strong>(706) 263-0175</strong>.</p>
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;font-size:12px;">
      <p style="margin:4px 0;font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p style="margin:4px 0;">723 N Wall St, Calhoun, GA 30701</p>
      <p style="margin:4px 0;"><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
    </div>
  </div>
</body>
</html>`;

    const mailOptions = {
      from: `Traffic & Barrier Solutions LLC <${apEmail}>`,
      to: email,
      bcc: [
        { name: 'TBS Accounts Payable', address: apEmail },
        { name: 'TBS', address: bcc1 },
        { name: 'TBS', address: bcc2 },
      ],
      subject: `NEW CUSTOMER & CREDIT APPLICATION — ${companyName}`,
      html: internalHtml,
    };

    const confirmOptions = {
      from: `Traffic & Barrier Solutions LLC <${apEmail}>`,
      to: email,
      subject: 'Your TBS Credit Application Has Been Received',
      html: confirmationHtml,
    };

    transporter7.sendMail(mailOptions, (err, info) => {
      if (err) console.error('Error sending internal email:', err);
      else console.log('Internal email sent:', info.response);
    });

    transporter7.sendMail(confirmOptions, (err, info) => {
      if (err) console.error('Error sending confirmation email:', err);
      else console.log('Confirmation email sent:', info.response);
    });

    res.status(201).json({ message: 'Application submitted successfully.', application: newApp });
  } catch (error) {
    console.error('Error submitting customer credit application:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { submitCustomerCreditApplication };
