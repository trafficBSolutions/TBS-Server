const express = require('express');
const router = express.Router();
const ShopInvoice = require('../models/shopinvoice');
const Quote = require('../models/quoteuser');
const { transporterMWAP } = require('../utils/emailConfig');
const { generateInvoicePdf } = require('../services/quotePDF');

// Get last invoice number used
router.get('/shop-invoices/last-number', async (req, res) => {
  try {
    const all = await ShopInvoice.find({ invoiceNumber: /^2026SS/i }).select('invoiceNumber');
    if (!all.length) return res.json({ lastNumber: '' });
    const highest = all.reduce((best, inv) => {
      return (inv.invoiceNumber || '').localeCompare(best, undefined, { numeric: true }) > 0 ? inv.invoiceNumber : best;
    }, '');
    res.json({ lastNumber: highest });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch last invoice number' });
  }
});

// Get shop invoices by month
router.get('/shop-invoices/month', async (req, res) => {
  try {
    const { month, year } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const invoices = await ShopInvoice.find({
      date: {
        $gte: startDate.toISOString().split('T')[0],
        $lte: endDate.toISOString().split('T')[0]
      }
    }).sort({ invoiceNumber: -1 });
    res.json(invoices);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch shop invoices' });
  }
});

// Update shop invoice (checks ShopInvoice first, falls back to Quote collection)
router.put('/shop-invoices/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let updated = await ShopInvoice.findByIdAndUpdate(id, { $set: req.body }, { new: true });
    if (!updated) {
      updated = await Quote.findByIdAndUpdate(id, { $set: req.body }, { new: true });
    }
    if (!updated) return res.status(404).json({ error: 'Invoice not found' });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

// Resend updated shop invoice email
router.post('/shop-invoices/:id/resend', async (req, res) => {
  try {
    const inv = await ShopInvoice.findById(req.params.id) || await Quote.findById(req.params.id);
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });

    const pdfBuffer = await generateInvoicePdf(inv);
    const emailList = inv.email.split(',').map(e => e.trim()).filter(e => e);

    await transporterMWAP.sendMail({
      from: 'Traffic & Barrier Solutions LLC <materialworx.ap@gmail.com>',
      to: emailList,
      cc: [
        { name: 'Traffic & Barrier Solutions LLC', address: 'tbsolutions9@gmail.com' },
        { name: 'Material Worx', address: 'materialworx2@gmail.com' },
        { name: 'Carson Speer', address: 'tbsolutions4@gmail.com' },
        { name: 'TBS', address: 'tbsolutions1999@gmail.com' },
      ],
      subject: `Updated Invoice #${inv.invoiceNumber} for ${inv.customer} - ${inv.company}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border-radius:8px;overflow:hidden;">
          <div style="background:#17365D;padding:18px 24px;text-align:center;">
            <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo%20White.svg" alt="Traffic &amp; Barrier Solutions" style="height:60px;" />
          </div>
          <div style="background:#fff;padding:30px;">
            <h2 style="color:#17365D;margin-top:0;">Dear ${inv.customer},</h2>
            <p style="font-size:16px;">Your invoice <strong>#${inv.invoiceNumber}</strong> has been updated. Please see the attached revised invoice.</p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin:20px 0;">
              <thead><tr style="background:#17365D;color:#fff;">
                <th style="padding:8px;text-align:left;">Item</th>
                <th style="padding:8px;text-align:left;">Notes</th>
                <th style="padding:8px;text-align:center;">Tax?</th>
                <th style="padding:8px;text-align:center;">Qty</th>
                <th style="padding:8px;text-align:right;">Per Unit</th>
                <th style="padding:8px;text-align:right;">Total</th>
              </tr></thead>
              <tbody>${(inv.rows || []).map(r => `<tr><td style="padding:6px;border:1px solid #ddd;">${r.item}</td><td style="padding:6px;border:1px solid #ddd;">${r.description}</td><td style="padding:6px;border:1px solid #ddd;text-align:center;">${inv.isTaxExempt ? 'No' : (r.taxable ? 'Yes' : 'No')}</td><td style="padding:6px;border:1px solid #ddd;text-align:center;">${r.qty}</td><td style="padding:6px;border:1px solid #ddd;text-align:right;">$${Number(r.unitPrice).toFixed(2)}</td><td style="padding:6px;border:1px solid #ddd;text-align:right;">$${(r.qty * r.unitPrice).toFixed(2)}</td></tr>`).join('')}</tbody>
            </table>
            <div style="text-align:right;font-size:13px;margin-bottom:20px;">
              <p style="margin:4px 0;">Subtotal: <strong>$${(inv.computed?.subtotal || 0).toFixed(2)}</strong></p>
              <p style="margin:4px 0;">Tax: <strong>$${(inv.computed?.taxDue || 0).toFixed(2)}</strong></p>
              ${inv.computed?.ccFee > 0 ? `<p style="margin:4px 0;">Card Fee (3%): <strong>$${inv.computed.ccFee.toFixed(2)}</strong></p>` : ''}
              <p style="margin:4px 0;font-size:15px;">TOTAL: <strong>$${(inv.computed?.total || 0).toFixed(2)}</strong></p>
            </div>
            <p style="font-size:16px;">If you have any questions, please email us at <a href="mailto:materialworx2@gmail.com">materialworx2@gmail.com</a>.</p>
            <div style="margin-top:20px;font-size:13px;color:#666;border-top:1px solid #ddd;padding-top:15px;">
              <p><strong>Bryson C Davis</strong></p>
              <p>Traffic &amp; Barrier Solutions, LLC</p>
              <p>723 N Wall Street, Calhoun, GA 30701</p>
            </div>
          </div>
        </div>`,
      attachments: [{
        filename: `TBS_Invoice_${inv.invoiceNumber}_${inv.customer.replace(/\s+/g, '_')}_${inv.date}.pdf`,
        content: pdfBuffer
      }]
    });

    res.json({ message: 'Invoice resent successfully' });
  } catch (e) {
    console.error('Resend shop invoice error:', e);
    res.status(500).json({ error: 'Failed to resend invoice' });
  }
});

// Send late payment notice
router.post('/shop-invoices/:id/late-notice', async (req, res) => {
  try {
    const inv = await ShopInvoice.findById(req.params.id);
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });

    const noticeDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const pdfBuffer = await generateInvoicePdf(inv);
    const emailList = inv.email.split(',').map(e => e.trim()).filter(e => e);

    await transporterMWAP.sendMail({
      from: 'Traffic & Barrier Solutions LLC <materialworx.ap@gmail.com>',
      to: emailList,
      cc: [
        { name: 'Traffic & Barrier Solutions LLC', address: 'tbsolutions9@gmail.com' },
        { name: 'Material Worx', address: 'materialworx2@gmail.com' },
        { name: 'Carson Speer', address: 'tbsolutions4@gmail.com' },
        { name: 'TBS', address: 'tbsolutions1999@gmail.com' },
      ],
      subject: `NOTICE OF OUTSTANDING INVOICE #${inv.invoiceNumber} — ${inv.customer} - ${inv.company}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border-radius:8px;overflow:hidden;">
          <div style="background:#17365D;padding:18px 24px;text-align:center;">
            <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo%20White.svg" alt="Traffic &amp; Barrier Solutions" style="height:60px;" />
          </div>
          <div style="background:#17365D;color:#fff;padding:14px 24px;">
            <h2 style="margin:0;font-size:18px;">NOTICE OF OUTSTANDING INVOICE &amp; LATE PAYMENT POLICY</h2>
          </div>
          <div style="border:1px solid #17365D;border-top:none;padding:24px;background:#fff;">
            <p style="font-size:15px;">Dear <strong>${inv.customer}</strong>,</p>
            <p style="font-size:15px;line-height:1.6;">Our records indicate that the attached invoice <strong>#${inv.invoiceNumber}</strong> from 2026 remains outstanding.</p>
            <div style="background:#fff8e1;border-left:4px solid #f9a825;padding:14px 18px;margin:20px 0;border-radius:4px;">
              <p style="margin:0 0 8px;font-size:14px;">Please ensure payment is received within <strong>14 days</strong> of the date of this notice (<strong>${noticeDate}</strong>).</p>
              <p style="margin:0 0 8px;font-size:14px;">Any remaining unpaid balance will be subject to a <strong>2.5% simple interest charge every 14 days</strong>, beginning 14 days from the date of this notice.</p>
              <p style="margin:0;font-size:14px;">Interest will be calculated on the original outstanding invoice balance and added as a separate charge.</p>
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin:16px 0;">
              <tr style="background:#f2f2f2;"><th style="padding:8px;text-align:left;border:1px solid #ddd;">Invoice #</th><th style="padding:8px;text-align:left;border:1px solid #ddd;">Date</th><th style="padding:8px;text-align:left;border:1px solid #ddd;">Company</th><th style="padding:8px;text-align:right;border:1px solid #ddd;">Amount Due</th></tr>
              <tr><td style="padding:8px;border:1px solid #ddd;">${inv.invoiceNumber}</td><td style="padding:8px;border:1px solid #ddd;">${inv.date}</td><td style="padding:8px;border:1px solid #ddd;">${inv.company}</td><td style="padding:8px;border:1px solid #ddd;text-align:right;font-weight:bold;">$${(inv.computed?.total || 0).toFixed(2)}</td></tr>
            </table>
            <p style="font-size:14px;">If you have any questions or can provide proof of payment, please email <a href="mailto:materialworx.ap@gmail.com">materialworx.ap@gmail.com</a>.</p>
            <p style="font-size:14px;">Thank you for your prompt attention to this matter.</p>
            <div style="margin-top:24px;padding-top:16px;border-top:1px solid #ddd;font-size:12px;color:#666;">
              <p style="margin:3px 0;"><strong>Traffic &amp; Barrier Solutions, LLC</strong></p>
              <p style="margin:3px 0;">723 N Wall Street, Calhoun, GA 30701</p>
              <p style="margin:3px 0;">materialworx.ap@gmail.com</p>
            </div>
          </div>
        </div>`,
      attachments: [{
        filename: `TBS_Invoice_${inv.invoiceNumber}_${inv.customer.replace(/\s+/g, '_')}_${inv.date}.pdf`,
        content: pdfBuffer
      }]
    });

    res.json({ message: 'Late notice sent successfully' });
  } catch (e) {
    console.error('Late notice error:', e);
    res.status(500).json({ error: 'Failed to send late notice' });
  }
});

module.exports = router;
