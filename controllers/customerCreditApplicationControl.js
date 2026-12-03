const CustomerCreditApplication = require('../models/customerCreditApplication');
const { transporter7 } = require('../utils/emailConfig');
const https = require('https');
const puppeteer = require('puppeteer');

const generatePdf = async (html) => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });
  const buffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' } });
  await browser.close();
  return buffer;
};

const apEmail = 'trafficandbarriersolutions.ap@gmail.com';

const row = (label, value) =>
  `<tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;width:40%;">${label}</td><td style="padding:6px 10px;border:1px solid #ddd;">${value || '—'}</td></tr>`;

const section = (title) =>
  `<h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:20px 0 10px;">${title}</h3>`;

const table = (rows) =>
  `<table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:4px;">${rows}</table>`;

const submitCustomerCreditApplication = async (req, res) => {
  try {
    const recaptchaToken = req.body.recaptchaToken;
    if (!recaptchaToken) return res.status(400).json({ error: 'reCAPTCHA token missing.' });

    // Verify with Google
    const secret = process.env.RECAPTCHA_SECRET_KEY;
    const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${secret}&response=${recaptchaToken}`;
    const captchaResult = await new Promise((resolve, reject) => {
      https.get(verifyUrl, (r) => {
        let data = '';
        r.on('data', chunk => data += chunk);
        r.on('end', () => resolve(JSON.parse(data)));
      }).on('error', reject);
    });
    if (!captchaResult.success) return res.status(400).json({ error: 'reCAPTCHA verification failed.' });

    const {
      companyName, dba, address, city, state, zip,
      mainPhone, companyEmail, primaryContact, primaryContactTitle,
      primaryContactPhone, primaryContactEmail, businessType, yearsInBusiness,
      apContactName, apDirectPhone, invoiceEmail, alternateEmail,
      poRequired, creditLimit, billingInstructions,
      references,
      paymentMethod,
      bankName, accountHolderName, abaRouting, accountNumber, accountType, bankContact,
      authorizedRepName, authorizedRepTitle
    } = req.body;

    if (!companyName || !primaryContact || !companyEmail) {
      return res.status(400).json({ error: 'Company name, primary contact, and company email are required.' });
    }
    if (!/\S+@\S+\.\S+/.test(companyEmail)) {
      return res.status(400).json({ error: 'Invalid company email address.' });
    }

    const refs = Array.isArray(references) ? references : (typeof references === 'string' ? JSON.parse(references) : [{}, {}, {}]);
    const w9Attached = !!(req.file);

    const newApp = await CustomerCreditApplication.create({
      companyName, dba, address, city, state, zip,
      mainPhone, companyEmail, primaryContact, primaryContactTitle,
      primaryContactPhone, primaryContactEmail, businessType, yearsInBusiness,
      apContactName, apDirectPhone, invoiceEmail, alternateEmail,
      poRequired, creditLimit, billingInstructions,
      references: refs,
      paymentMethod,
      bankName, accountHolderName, abaRouting, accountNumber, accountType, bankContact,
      w9Attached: w9Attached,
      authorizedRepName, authorizedRepTitle
    });

    const refRows = refs.map((r, i) => `
      ${section(`Trade Reference ${i + 1}`)}
      ${table(
        row('Company', r.companyName) +
        row('Contact', r.contactName) +
        row('Phone', r.phone) +
        row('Email', r.email)
      )}`).join('');

    const internalHtml = `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:680px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#17365D;border-radius:6px;padding:14px 20px;margin-bottom:20px;">
      <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo%20White.svg" alt="TBS" width="120" style="display:block;margin-bottom:8px;" />
      <div style="color:#fff;font-size:18px;font-weight:800;">NEW CUSTOMER &amp; CREDIT APPLICATION</div>
      <div style="color:rgba(255,255,255,0.85);font-size:14px;margin-top:4px;">${companyName}${dba ? ` DBA ${dba}` : ''}</div>
    </div>
    ${section('01 — Company Information')}
    ${table(
      row('Legal Company Name', companyName) +
      row('DBA', dba) +
      row('Address', `${address || '—'}, ${city || '—'}, ${state || '—'} ${zip || '—'}`) +
      row('Main Phone', mainPhone) +
      row('Company Email', companyEmail) +
      row('Primary Contact / Title', `${primaryContact}${primaryContactTitle ? ` — ${primaryContactTitle}` : ''}`) +
      row('Contact Phone / Email', `${primaryContactPhone || '—'} / ${primaryContactEmail || '—'}`) +
      row('Business Type', businessType) +
      row('Years in Business', yearsInBusiness)
    )}
    ${section('02 — Accounts Payable')}
    ${table(
      row('AP Contact', apContactName) +
      row('Direct Phone', apDirectPhone) +
      row('Invoice Email', invoiceEmail) +
      row('Alternate Email', alternateEmail) +
      row('PO Required', poRequired) +
      row('Requested Credit Limit', creditLimit) +
      row('Billing Instructions', billingInstructions)
    )}
    ${refRows}
    ${section('04 — Preferred Payment Method')}
    ${table(row('Payment Method', paymentMethod))}
    ${paymentMethod === 'ACH' ? `
    ${section('05 — ACH Banking Information')}
    ${table(
      row('Bank Name', bankName) +
      row('Account Holder', accountHolderName) +
      row('ABA Routing', abaRouting) +
      row('Account Number', accountNumber) +
      row('Account Type', accountType) +
      row('Bank Contact', bankContact)
    )}` : ''}
    ${section('06 — Documentation')}
    ${table(row('W-9 Attached', w9Attached ? 'Yes — file attached to confirmation email' : 'No — to be sent separately'))}
    ${section('07 — Authorized Representative')}
    ${table(
      row('Name', authorizedRepName) +
      row('Title', authorizedRepTitle)
    )}
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;font-size:12px;">
      <p style="margin:4px 0;font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p style="margin:4px 0;">723 N Wall St, Calhoun, GA 30701</p>
      <p style="margin:4px 0;"><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
    </div>
  </div>
</body></html>`;

    const confirmationHtml = `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#17365D;border-radius:6px;padding:14px 20px;margin-bottom:20px;">
      <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo%20White.svg" alt="TBS" width="120" style="display:block;margin-bottom:8px;" />
      <div style="color:#fff;font-size:18px;font-weight:800;">APPLICATION RECEIVED</div>
    </div>
    <p style="font-size:14px;">Dear <strong>${primaryContact}</strong>,</p>
    <p style="font-size:14px;">Thank you for submitting a New Customer &amp; Credit Application for <strong>${companyName}</strong>. We have received your application and will review it shortly.</p>
    <p style="font-size:14px;">If you have any questions, please contact us at <a href="mailto:trafficandbarriersolutions.ap@gmail.com">trafficandbarriersolutions.ap@gmail.com</a> or call <strong>(706) 263-0175</strong>.</p>
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;font-size:12px;">
      <p style="margin:4px 0;font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p style="margin:4px 0;">723 N Wall St, Calhoun, GA 30701</p>
      <p style="margin:4px 0;"><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
    </div>
  </div>
</body></html>`;

    const toEmail = invoiceEmail || companyEmail;

    const pdfBuffer = await generatePdf(internalHtml);
    const pdfAttachment = { filename: `CreditApplication_${companyName}.pdf`, content: pdfBuffer, contentType: 'application/pdf' };

    const w9Attachment = req.file ? [{
      filename: req.file.originalname || 'W9.pdf',
      content: req.file.buffer,
      contentType: req.file.mimetype,
    }] : [];

    transporter7.sendMail({
      from: `Traffic & Barrier Solutions LLC <${apEmail}>`,
      to: apEmail,
      subject: `NEW CUSTOMER & CREDIT APPLICATION — ${companyName}`,
      html: internalHtml,
    }, (err, info) => {
      if (err) console.error('Internal email error:', err);
      else console.log('Internal email sent:', info.response);
    });

    transporter7.sendMail({
      from: `Traffic & Barrier Solutions LLC <${apEmail}>`,
      to: apEmail,
      subject: `[CONFIDENTIAL] Credit Application PDF — ${companyName}`,
      html: `<p style="font-family:Arial,sans-serif;font-size:13px;">Confidential full application PDF for <strong>${companyName}</strong>. Do not forward externally.</p>`,
      attachments: [pdfAttachment],
    }, (err, info) => {
      if (err) console.error('PDF email error:', err);
      else console.log('PDF email sent:', info.response);
    });

    transporter7.sendMail({
      from: `Traffic & Barrier Solutions LLC <${apEmail}>`,
      to: toEmail,
      cc: ['tbsolutions9@gmail.com', 'tbsolutions1995@gmail.com', 'tbsolutions1999@gmail.com'],
      subject: 'Your TBS Credit Application Has Been Received',
      html: confirmationHtml,
      attachments: w9Attachment,
    }, (err, info) => {
      if (err) console.error('Confirmation email error:', err);
      else console.log('Confirmation email sent:', info.response);
    });

    res.status(201).json({ message: 'Application submitted successfully.', application: newApp });
  } catch (error) {
    console.error('Error submitting customer credit application:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getCustomerCreditApplications = async (req, res) => {
  try {
    const apps = await CustomerCreditApplication.find().sort({ submittedAt: -1 });
    res.json(apps);
  } catch (error) {
    console.error('Error fetching credit applications:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { submitCustomerCreditApplication, getCustomerCreditApplications };
