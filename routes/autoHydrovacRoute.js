const express = require('express');
const router = express.Router();
const { submitHydrovac, getHydrovacByMonth, getHydrovacByDay } = require('../controllers/autoHydrovacControl');
const HydrovacRequest = require('../models/hydrovacRequest');
const { transporter } = require('../utils/emailConfig');

const myEmail = 'tbsolutions9@gmail.com';
const userEmail = 'tbsolutions4@gmail.com';
const foremanmail = 'materialworx2@gmail.com';
const damienemail = 'tbsolutions14@gmail.com';

router.post('/hydrovac', submitHydrovac);
router.get('/hydrovac/month', getHydrovacByMonth);
router.get('/hydrovac/day', getHydrovacByDay);

router.get('/hydrovac/:id', async (req, res) => {
  try {
    const job = await HydrovacRequest.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Request not found' });
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 🔄 Reschedule hydrovac request
router.patch('/reschedule-hydrovac/:id', async (req, res) => {
  try {
    const job = await HydrovacRequest.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Request not found' });

    const { newDate } = req.body;
    if (!newDate) return res.status(400).json({ error: 'New date is required' });

    const nowET = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
    nowET.setHours(0, 0, 0, 0);
    const newDateObj = new Date(newDate);
    newDateObj.setHours(0, 0, 0, 0);

    if (newDateObj < nowET) return res.status(400).json({ error: 'Cannot reschedule to a past date.' });
    if (job.cancelled) return res.status(400).json({ error: 'Cannot reschedule a cancelled request.' });

    const oldDate = job.preferredDate;
    job.originalDate = job.originalDate || oldDate;
    job.preferredDate = newDate;
    job.rescheduled = true;
    job.rescheduledAt = new Date();
    await job.save();

    const rescheduleLink = `https://www.trafficbarriersolutions.com/reschedule-hydrovac/${job._id}`;
    const cancelLink = `https://www.trafficbarriersolutions.com/cancel-hydrovac/${job._id}`;

    const mail = {
      from: 'Traffic & Barrier Solutions LLC <tbsolutions9@gmail.com>',
      to: job.email,
      cc: [
        { name: 'Traffic & Barrier Solutions, LLC', address: myEmail },
        { name: 'Carson Speer', address: userEmail },
        { name: 'Dasia Diskey', address: foremanmail },
        { name: 'Damien Diskey', address: damienemail }
      ],
      subject: 'HYDROVAC SERVICE REQUEST RESCHEDULED',
      html: `
<html><body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#efad76;border-radius:6px;margin:0 0 20px;padding:14px 20px;">
      <div style="color:#000;font-size:18px;font-weight:800;">HYDROVAC REQUEST RESCHEDULED</div>
      <div style="font-size:14px;margin-top:4px;">${job.first} ${job.last}</div>
    </div>
    <p>Hi <strong>${job.first}</strong>, your hydrovac request has been rescheduled:</p>
    <ul><li><strong>Original Date:</strong> ${oldDate}</li><li><strong>New Date:</strong> ${newDate}</li></ul>
    <p><a href="${rescheduleLink}">Reschedule Again</a> | <a href="${cancelLink}">Cancel Request</a></p>
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;">
      <p style="font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p>721 N Wall St, Calhoun, GA 30701 | materialworx2@gmail.com</p>
    </div>
  </div>
</body></html>`
    };

    transporter.sendMail(mail, (err) => { if (err) console.error('Reschedule email error:', err); });
    res.status(200).json({ message: `Rescheduled from ${oldDate} to ${newDate}`, job });
  } catch (err) {
    console.error('Error rescheduling hydrovac:', err);
    res.status(500).json({ error: 'Failed to reschedule' });
  }
});

// 🗑️ Cancel hydrovac request
router.delete('/cancel-hydrovac/:id', async (req, res) => {
  try {
    const job = await HydrovacRequest.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Request not found' });
    if (job.cancelled) return res.status(400).json({ error: 'Request is already cancelled.' });

    const nowET = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
    nowET.setHours(0, 0, 0, 0);
    const jobDate = new Date(job.preferredDate);
    jobDate.setHours(0, 0, 0, 0);

    if (jobDate < nowET) return res.status(400).json({ error: 'Cannot cancel a past request.' });

    job.cancelled = true;
    job.cancelledAt = new Date();
    await job.save();

    const mail = {
      from: 'Traffic & Barrier Solutions LLC <tbsolutions9@gmail.com>',
      to: job.email,
      cc: [
        { name: 'Traffic & Barrier Solutions, LLC', address: myEmail },
        { name: 'Carson Speer', address: userEmail },
        { name: 'Dasia Diskey', address: foremanmail },
        { name: 'Damien Diskey', address: damienemail }
      ],
      subject: 'HYDROVAC SERVICE REQUEST CANCELLED',
      html: `
<html><body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#17365D;border-radius:6px;margin:0 0 20px;padding:14px 20px;">
      <div style="color:#fff;font-size:18px;font-weight:800;">HYDROVAC REQUEST CANCELLED</div>
      <div style="color:rgba(255,255,255,0.85);font-size:14px;margin-top:4px;">${job.first} ${job.last}</div>
    </div>
    <p>Hi <strong>${job.first}</strong>, your hydrovac service request for <strong>${job.preferredDate}</strong> has been cancelled.</p>
    <p><strong>Company:</strong> ${job.company}</p>
    <p><strong>Service Type:</strong> ${job.serviceType}</p>
    <p><strong>Location:</strong> ${job.address}, ${job.city}, ${job.state} ${job.zip}</p>
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;">
      <p style="font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p>721 N Wall St, Calhoun, GA 30701 | materialworx2@gmail.com</p>
    </div>
  </div>
</body></html>`
    };

    transporter.sendMail(mail, (err) => { if (err) console.error('Cancel email error:', err); });
    res.status(200).json({ message: 'Hydrovac request cancelled', job });
  } catch (err) {
    console.error('Error cancelling hydrovac:', err);
    res.status(500).json({ error: 'Failed to cancel' });
  }
});

module.exports = router;
