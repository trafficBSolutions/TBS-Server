const HydrovacRequest = require('../models/hydrovacRequest');
const { transporter } = require('../utils/emailConfig');
const axios = require('axios');

const myEmail = 'tbsolutions9@gmail.com';
const userEmail = 'tbsolutions4@gmail.com';
const foremanmail = 'materialworx2@gmail.com';
const damienemail = 'tbsolutions14@gmail.com';
const submitHydrovac = async (req, res) => {
  try {
    const { first, last, company, email, phone, address, city, state, zip, serviceType, preferredDate, message, token } = req.body;

    if (!token) return res.status(400).json({ error: 'reCAPTCHA token is missing.' });

    const secretKey = process.env.RECAPTCHA_SECRET_KEY;
    const { data } = await axios.post('https://www.google.com/recaptcha/api/siteverify', null, {
      params: { secret: secretKey, response: token }
    });
    if (!data.success || data.score < 0.4) return res.status(400).json({ error: 'Failed reCAPTCHA verification.' });

    if (!/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ error: 'Invalid email address' });

    const newRequest = await HydrovacRequest.create({ first, last, company, email, phone, address, city, state, zip, serviceType, preferredDate, message });

    const rescheduleLink = `https://www.trafficbarriersolutions.com/reschedule-hydrovac/${newRequest._id}`;
    const cancelLink = `https://www.trafficbarriersolutions.com/cancel-hydrovac/${newRequest._id}`;

    const mailOptions = {
      from: 'Traffic & Barrier Solutions LLC <tbsolutions9@gmail.com>',
      to: email,
      cc: [
        { name: 'Traffic & Barrier Solutions, LLC', address: myEmail },
        { name: 'Carson Speer', address: userEmail },
        { name: 'Dasia Diskey', address: foremanmail },
        { name: 'Damien Diskey', address: damienemail }
      ],
      subject: 'HYDROVAC SERVICE REQUEST',
      html: `
<html>
<body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#efad76;border-radius:6px;margin:0 0 20px;padding:14px 20px;display:table;width:100%;box-sizing:border-box;">
      <div style="display:table-cell;vertical-align:middle;width:130px;">
        <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo.svg" alt="TBS" width="120" style="display:block;" />
      </div>
      <div style="display:table-cell;vertical-align:middle;text-align:right;">
        <div style="color:#fff;font-size:18px;font-weight:800;">HYDROVAC SERVICE REQUEST</div>
        <div style="color:rgba(255,255,255,0.85);font-size:14px;margin-top:4px;">${first} ${last}</div>
      </div>
    </div>
    <div style="background:#f9f9f9;padding:14px;border-radius:6px;margin-bottom:20px;">
      <p style="margin:4px 0;">Hi <strong>${first} ${last}</strong>, your hydrovac service request has been received! We will contact you within 48 hours.</p>
    </div>
    <h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Contact Info</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;width:50%;">Name</td><td style="padding:6px 10px;border:1px solid #ddd;">${first} ${last}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Company</td><td style="padding:6px 10px;border:1px solid #ddd;">${company}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:6px 10px;border:1px solid #ddd;">${email}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Phone</td><td style="padding:6px 10px;border:1px solid #ddd;">${phone}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Job Site</td><td style="padding:6px 10px;border:1px solid #ddd;">${address}, ${city}, ${state} ${zip}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Service Type</td><td style="padding:6px 10px;border:1px solid #ddd;">${serviceType}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Preferred Date</td><td style="padding:6px 10px;border:1px solid #ddd;">${preferredDate}</td></tr>
      ${message ? `<tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Message</td><td style="padding:6px 10px;border:1px solid #ddd;">${message}</td></tr>` : ''}
    </table>
    <h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Manage Your Request</h3>
    <ul style="margin:0 0 20px;">
      <li><a href="${rescheduleLink}">Reschedule</a> | <a href="${cancelLink}">Cancel</a></li>
    </ul>
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;">
      <p style="margin:4px 0;font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p style="margin:4px 0;">721 N Wall St, Calhoun, GA 30701 &nbsp;|&nbsp; materialworx2@gmail.com</p>
      <p style="margin:4px 0;"><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
    </div>
  </div>
</body>
</html>`
    };

    transporter.sendMail(mailOptions, (err, info) => {
      if (err) console.log('Error sending hydrovac email:', err);
      else console.log('Hydrovac email sent:', info.response);
    });

    res.status(201).json({ message: 'Hydrovac request submitted successfully', newRequest });
  } catch (error) {
    console.error('Error submitting hydrovac request:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getHydrovacByMonth = async (req, res) => {
  try {
    const { month, year } = req.query;
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);
    const results = await HydrovacRequest.find({ createdAt: { $gte: start, $lt: end } }).sort({ createdAt: -1 });
    res.json(results);
  } catch (e) {
    console.error('Error fetching monthly hydrovac requests:', e);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getHydrovacByDay = async (req, res) => {
  try {
    const { date } = req.query;
    const start = new Date(date);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);
    const results = await HydrovacRequest.find({ createdAt: { $gte: start, $lt: end } }).sort({ createdAt: -1 });
    res.json(results);
  } catch (e) {
    console.error('Error fetching daily hydrovac requests:', e);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { submitHydrovac, getHydrovacByMonth, getHydrovacByDay };
