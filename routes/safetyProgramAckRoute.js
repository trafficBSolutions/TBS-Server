const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const SafetyProgramAck = require('../models/safetyProgramAck');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function toDataUri(absPath) {
  const ext = path.extname(absPath).toLowerCase();
  const mime =
    ext === '.png' ? 'image/png' :
    ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' :
    ext === '.svg' ? 'image/svg+xml' :
    'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(absPath).toString('base64')}`;
}

const SECTION_LABELS = [
  'Section 1 – Company-Wide Safety Policies',
  'Section 2 – Daily Jobsite Safety Inspection',
  'Section 3 – Stop Work Authority',
  'Section 4 – Jobsite Photo Documentation',
  'Section 5 – Employee Certification & Training',
  'Section 6 – Weekly Safety Meetings',
  'Section 7 – Accident & Incident Reporting',
  'Section 8 – Company Vehicle Safety',
  'Section 9 – Safety Violation Classification',
];

function renderSafetyHTML(firstName, lastName, signature, safetyChecks, anyResponse, assets) {
  const estDate = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
  const checksHtml = SECTION_LABELS.map((label, i) => {
    const checked = safetyChecks[i + 1];
    return `<li style="margin-bottom:4px;">${checked ? '☑' : '☐'} ${label}</li>`;
  }).join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>Safety Program Acknowledgment – ${firstName} ${lastName}</title>
<style>
  @page { size: Letter; margin: 10mm; }
  body { font-family: Arial, sans-serif; font-size: 9px; margin: 0; line-height: 1.4; }
  .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%); opacity: 0.08; z-index: -1; }
  .watermark img { height: 500px; }
  .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #efad76; padding-bottom: 10px; margin-bottom: 15px; }
  .header img { height: 50px; }
  h1 { margin: 0; font-size: 18px; }
  h2 { font-size: 13px; margin: 0 0 4px 0; }
  .sub { font-size: 10px; margin: 2px 0 0 0; }
  .section { margin: 8px 0; padding: 6px; border: 1px solid #ddd; border-radius: 4px; page-break-inside: avoid; }
  .section h3 { margin: 0 0 6px 0; background: #efad76; padding: 4px; border-radius: 3px; font-size: 11px; }
  .section p, .section ul, .section li { margin: 3px 0; font-size: 9px; }
  .section ul { padding-left: 18px; }
  .sig-section { text-align: center; margin-top: 12px; page-break-before: always; }
  .sig-section img.sig { max-height: 80px; border: 1px solid #ddd; border-radius: 4px; }
  .ack-box { border: 2px solid #efad76; padding: 10px; margin: 10px 0; background: #fff9f0; }
</style>
</head>
<body>
  <div class="watermark"><img src="${assets.cone}" alt=""/></div>

  <div class="header">
    <img src="${assets.logo}" alt="TBS Logo"/>
    <div>
      <h1>Safety &amp; Risk Management Program – 2027</h1>
      <p class="sub">Traffic &amp; Barrier Solutions, LLC &nbsp;|&nbsp; Employee Acknowledgment &nbsp;|&nbsp; ${estDate}</p>
    </div>
  </div>

  <div class="section">
    <h3>Program Overview</h3>
    <p>This document establishes the TBS Safety and Risk Management Program effective January 1, 2027.
    All employees are required to read, understand, and comply with each section.</p>
  </div>

  <div class="section">
    <h3>1. Company-Wide Safety Policies</h3>
    <p>Fifteen written safety policies are established covering: Daily Jobsite Safety Inspection (Critical),
    Stop Work Authority (Critical), Work Zone Photo Documentation (Critical), Accident and Incident Reporting (Critical),
    Employee Certification Requirements (Critical), Company Vehicle Safety (Critical), Customer Safety Responsibilities (Critical),
    Cell Phone and Distraction Policy (High), PPE Requirements (High), Weather and Environmental Safety (High),
    Equipment Inspection Policy (High), Weekly Safety Meetings (High), Near-Miss Reporting (High),
    Safety Violation and Retraining (High), and Fatigue Management (High).</p>
  </div>

  <div class="section">
    <h3>2. Daily Jobsite Safety Inspection</h3>
    <p>A Pre-Work Safety Inspection must be completed by the crew leader or foreman before operations begin on every job.
    A failed critical safety item prevents work from being authorized until the hazard is corrected.
    All employees must cooperate with the inspection and not begin work until the foreman confirms it is complete.</p>
  </div>

  <div class="section">
    <h3>3. Stop Work Authority Policy</h3>
    <p>All employees are authorized to initiate or request the safe suspension of any operation when they reasonably believe
    a condition presents a danger to employees, contractors, motorists, pedestrians, or the general public.
    No employee shall be disciplined or penalized for reporting a safety concern or exercising Stop Work Authority in good faith.
    Customer instructions and financial considerations shall not supersede applicable safety requirements.</p>
  </div>

  <div class="section">
    <h3>4. Mandatory Jobsite Photo Documentation</h3>
    <p>Employees must upload photographs before work begins, when the traffic control configuration changes, and when work is completed,
    where it is safe to do so. Employees must never enter an active travel lane or become distracted from flagging duties to take pictures.</p>
  </div>

  <div class="section">
    <h3>5. Employee Certification &amp; Training Requirements</h3>
    <p>Employees may only be assigned duties for which they hold current, valid qualifications including flagger certification,
    valid driver's license, safety orientation, MUTCD training, and equipment-specific training.
    Employees with expired certifications will be restricted from applicable assignments until recertified.</p>
  </div>

  <div class="section">
    <h3>6. Weekly Mandatory Safety Meetings</h3>
    <p>A 10–15 minute paid safety meeting is held every Monday morning. Attendance is mandatory.
    The 12-week rotation covers: MUTCD standards, flagging procedures, PPE, distracted driving, flagger escape routes,
    accident response, defensive driving, aggressive motorists, equipment inspection, weather safety,
    nighttime operations, and hazard identification.</p>
  </div>

  <div class="section">
    <h3>7. Accident &amp; Incident Reporting</h3>
    <p>All employee injuries, vehicle accidents, public accidents, property damage, near misses, work zone intrusions,
    equipment failures, motorist aggression, and unsafe customer instructions must be reported immediately and documented
    within 24 hours. No employee will be penalized for reporting an injury, near miss, or safety concern.</p>
  </div>

  <div class="section">
    <h3>8. Company Vehicle Safety Program</h3>
    <p>All employees who operate company vehicles must complete a daily vehicle inspection before leaving the shop.
    Seat belts must be worn at all times. No speeding, distracted driving, or unauthorized passengers.
    Employees are personally responsible for traffic citations incurred during vehicle operation.</p>
  </div>

  <div class="section">
    <h3>9. Safety Violation Classification System</h3>
    <p>Level 1 – Minor (coaching) | Level 2 – Serious (written warning and retraining) |
    Level 3 – Critical (removal from duties and investigation) | Level 4 – Gross Misconduct (investigation and possible termination).
    Discipline will never be applied to the act of reporting an injury, near miss, or safety concern.</p>
  </div>

  <div class="section">
    <h3>Sections Acknowledged</h3>
    <ul>${checksHtml}</ul>
  </div>

  ${anyResponse ? `<div class="section"><h3>Employee Comments</h3><p>${anyResponse}</p></div>` : ''}

  <div class="sig-section">
    <div class="ack-box">
      <h2>Employee Acknowledgment</h2>
      <p><strong>Name:</strong> ${firstName} ${lastName}</p>
      <p><strong>Date:</strong> ${estDate}</p>
      <p><strong>Program Version:</strong> 2027-01-01</p>
    </div>
    <h3 style="margin-top:10px;">Employee Signature</h3>
    <img class="sig" src="${signature}" alt="Signature"/>
    <p><strong>${firstName} ${lastName}</strong></p>
  </div>
</body>
</html>`;
}

async function generateSafetyPdf(firstName, lastName, signature, safetyChecks, anyResponse) {
  const conePath = path.join(__dirname, '..', 'public', 'brand', 'tbs-cone.svg');
  const logoPath = path.join(__dirname, '..', 'public', 'TBSPDF7.png');
  const assets = { cone: toDataUri(conePath), logo: toDataUri(logoPath) };
  const html = renderSafetyHTML(firstName, lastName, signature, safetyChecks, anyResponse, assets);

  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || puppeteer.executablePath(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
           '--disable-accelerated-2d-canvas', '--no-first-run', '--no-zygote',
           '--single-process', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setDefaultTimeout(60000);
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 60000 });
    return await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
      timeout: 60000,
    });
  } finally {
    await browser.close();
  }
}

router.post('/api/safety-program-acknowledgment', async (req, res) => {
  try {
    const { firstName, lastName, signature, safetyChecks, anyResponse, signedAt } = req.body;

    if (!firstName || !lastName || !signature) {
      return res.status(400).json({ error: 'firstName, lastName, and signature are required' });
    }

    const pdfBuffer = await generateSafetyPdf(firstName, lastName, signature, safetyChecks || {}, anyResponse || '');
    const sigBuffer = Buffer.from(signature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
    const estDate = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });

    const checksHtml = SECTION_LABELS.map((label, i) => {
      const checked = (safetyChecks || {})[i + 1];
      return `<li>${checked ? '✅' : '☐'} ${label}</li>`;
    }).join('');

    const mailOptions = {
      from: 'Traffic & Barrier Solutions LLC <tbsolutions9@gmail.com>',
      to: ['tbsolutions1999@gmail.com'],
      cc: [
        { name: 'Traffic & Barrier Solutions, LLC', address: 'tbsolutions9@gmail.com' },
        { name: 'Carson Speer', address: 'tbsolutions4@gmail.com' },
        { name: 'Bryson Davis', address: 'tbsolutions3@gmail.com' },
        { name: 'Damien Diskey', address: 'tbsolutions14@gmail.com' },
        { name: 'Dasia Diskey', address: 'materialworx2@gmail.com' }
      ],
      subject: `Safety Program Acknowledgment – ${firstName} ${lastName}`,
      html: `
        <html>
          <body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
            <div style="max-width:600px;margin:auto;background:#fff;padding:20px;border-radius:8px;">
              <div style="background:#efad76;border-radius:6px;margin:0 0 20px;padding:14px 20px;display:table;width:100%;box-sizing:border-box;">
                <div style="display:table-cell;vertical-align:middle;width:130px;">
                  <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo.svg" alt="TBS" width="120" style="display:block;"/>
                </div>
                <div style="display:table-cell;vertical-align:middle;text-align:right;">
                  <div style="color:#000;font-size:18px;font-weight:800;">
                    SAFETY &amp; RISK MANAGEMENT PROGRAM &#8211; 2027</div>
                  <div style="color:rgba(0,0,0,0.7);font-size:14px;margin-top:4px;">Employee Acknowledgment</div>
                </div>
              </div>
              <p>An employee has signed the TBS Safety &amp; Risk Management Program &#8211; 2027.</p>
              <h3>Employee Information</h3>
              <ul>
                <li><strong>Name:</strong> ${firstName} ${lastName}</li>
                <li><strong>Date:</strong> ${estDate}</li>
                <li><strong>Program Version:</strong> 2027-01-01</li>
              </ul>
              <h3>Sections Acknowledged</h3>
              <ul>${checksHtml}</ul>
              ${anyResponse ? `<h3>Employee Comments</h3><p>${anyResponse}</p>` : ''}
              <h3>Employee Signature</h3>
              <div style="text-align:center;padding:10px;border:1px solid #ddd;background:#f9f9f9;">
                <img src="cid:signature" alt="Signature" style="max-width:300px;max-height:100px;border:1px solid #ddd;border-radius:4px;"/>
              </div>
              <hr style="margin:20px 0;"/>
              <div style="text-align:center;margin-bottom:16px;">
                <a href="https://www.trafficbarriersolutions.com/employee-dashboard"
                   style="display:inline-block;background:#1e3a8a;color:#fff;padding:12px 28px;border-radius:6px;text-decoration:none;font-weight:bold;font-size:15px;">
                  Go to Employee Dashboard
                </a>
              </div>
              <p style="font-size:14px;text-align:center;">Traffic &amp; Barrier Solutions, LLC<br/>P.O. Box 155, Calhoun, GA 30703<br/>
              Phone: (706) 263-0175<br/><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
            </div>
          </body>
        </html>
      `,
      attachments: [
        { filename: `${firstName}_${lastName}_signature.png`, content: sigBuffer, cid: 'signature' },
{ filename: `${firstName}_${lastName}_safety_program_acknowledgment.pdf`, content: pdfBuffer, contentType: 'application/pdf' },
      ],
    };

    await SafetyProgramAck.create({
      firstName,
      lastName,
      safetyChecks: safetyChecks || {},
      anyResponse: anyResponse || '',
      signature,
      signedAt: signedAt ? new Date(signedAt) : new Date(),
    });

    await transporter.sendMail(mailOptions);
    res.status(200).json({ message: 'Safety program acknowledgment submitted successfully' });
  } catch (error) {
    console.error('Error submitting safety program acknowledgment:', error);
    res.status(500).json({ error: 'Failed to submit acknowledgment' });
  }
});

module.exports = router;
