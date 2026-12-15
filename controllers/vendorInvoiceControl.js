const VendorInvoice = require('../models/vendorInvoice');
const { transporter } = require('../utils/emailConfig');
const PDFDocument = require('pdfkit');
const https = require('https');
const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are accepted.'));
  },
});
exports.uploadMiddleware = upload.single('invoicePdf');

const LOGO_IMG = '<img src="https://tbs-server.onrender.com/public/TBS%20New%20logo.svg" alt="TBS" width="120" style="display:block;margin:0 auto 10px" />';

const RECAPTCHA_SECRET = process.env.RECAPTCHA_SECRET_KEY;
const ADMIN_EMAIL = 'tbsolutions9@gmail.com';

async function verifyRecaptcha(token) {
  return new Promise((resolve) => {
    const params = new URLSearchParams({ secret: RECAPTCHA_SECRET, response: token });
    const options = {
      hostname: 'www.google.com',
      path: `/recaptcha/api/siteverify?${params}`,
      method: 'POST',
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ success: false }); }
      });
    });
    req.on('error', () => resolve({ success: false }));
    req.end();
  });
}

function generateVendorInvoicePDF(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('Vendor Invoice Submission', { align: 'center' }).moveDown(0.5);
    doc.fontSize(12).text('Traffic & Barrier Solutions, LLC', { align: 'center' });
    doc.text('723 N Wall St, Calhoun, GA 30701', { align: 'center' }).moveDown(1.5);

    doc.fontSize(13)
      .text(`Vendor Name: ${data.vendorName}`).moveDown(0.4)
      .text(`Vendor Email: ${data.vendorEmail}`).moveDown(0.4);
    if (data.vendorPhone) doc.text(`Phone: ${data.vendorPhone}`).moveDown(0.4);
    if (data.invoiceNumber) doc.text(`Invoice #: ${data.invoiceNumber}`).moveDown(0.4);
    if (data.invoiceDate) doc.text(`Invoice Date: ${new Date(data.invoiceDate).toLocaleDateString()}`).moveDown(0.4);
    if (data.dueDate) doc.text(`Due Date: ${new Date(data.dueDate).toLocaleDateString()}`).moveDown(0.4);
    doc.text(`Amount: $${Number(data.amount).toFixed(2)}`).moveDown(0.4);
    if (data.description) doc.text(`Description: ${data.description}`).moveDown(0.4);

    doc.moveDown(2).fontSize(10).fillColor('#555').text(
      `Submitted on ${new Date().toLocaleString()}`,
      { align: 'right' }
    );

    doc.end();
  });
}

// POST /vendor-invoice/submit
exports.submitVendorInvoice = async (req, res) => {
  try {
    const { vendorName, vendorEmail, vendorPhone, invoiceNumber, invoiceDate, dueDate, amount, description, recaptchaToken } = req.body;
    const uploadedFile = req.file;

    if (!vendorName || !vendorEmail || !amount) {
      return res.status(400).json({ error: 'Vendor name, email, and amount are required.' });
    }
    if (isNaN(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number.' });
    }

    // Verify reCAPTCHA
    if (!recaptchaToken) return res.status(400).json({ error: 'reCAPTCHA token missing.' });
    const captchaResult = await verifyRecaptcha(recaptchaToken);
    if (!captchaResult.success) {
      return res.status(400).json({ error: 'reCAPTCHA verification failed. Please try again.' });
    }

    const pdfName = `VendorInvoice_${vendorName.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
    const pdfBuffer = uploadedFile
      ? uploadedFile.buffer
      : await generateVendorInvoicePDF({ vendorName, vendorEmail, vendorPhone, invoiceNumber, invoiceDate, dueDate, amount, description });

    const record = await VendorInvoice.create({
      vendorName, vendorEmail, vendorPhone, invoiceNumber,
      invoiceDate: invoiceDate ? new Date(invoiceDate) : undefined,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      amount: Number(amount),
      description,
      pdfData: pdfBuffer,
      pdfName,
    });

    // Notify TBS admin
    transporter.sendMail({
      from: 'Traffic & Barrier Solutions LLC <tbsolutions9@gmail.com>',
      to: ADMIN_EMAIL,
      subject: `New Vendor Invoice — ${vendorName}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:0;background:#fff;border-radius:8px;overflow:hidden">
          <div style="background:#efad76;padding:20px 24px;text-align:center">
            ${LOGO_IMG}
            <h2 style="margin:0;font-size:20px;color:#1a1a1a">New Vendor Invoice Received</h2>
          </div>
          <div style="padding:24px">
            <p><strong>Vendor:</strong> ${vendorName}</p>
            <p><strong>Email:</strong> ${vendorEmail}</p>
            ${vendorPhone ? `<p><strong>Phone:</strong> ${vendorPhone}</p>` : ''}
            ${invoiceNumber ? `<p><strong>Invoice #:</strong> ${invoiceNumber}</p>` : ''}
            <p><strong>Amount:</strong> $${Number(amount).toFixed(2)}</p>
            ${dueDate ? `<p><strong>Due Date:</strong> ${new Date(dueDate).toLocaleDateString()}</p>` : ''}
            ${description ? `<p><strong>Description:</strong> ${description}</p>` : ''}
            <p style="margin-top:20px;color:#555">The completed PDF is attached.</p>
          </div>
          <div style="background:#f5f5f5;padding:14px 24px;text-align:center;font-size:12px;color:#888">
            Traffic &amp; Barrier Solutions, LLC &bull; 723 N Wall St, Calhoun, GA 30701
          </div>
        </div>`,
      attachments: [{ filename: pdfName, content: pdfBuffer }],
    }).catch((e) => console.error('[vendor-invoice] email error:', e));

    return res.status(201).json({ message: 'Invoice submitted successfully.', id: record._id });
  } catch (err) {
    console.error('[vendor-invoice] submit error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

// GET /vendor-invoice/all  (admin)
exports.getAllVendorInvoices = async (req, res) => {
  try {
    const records = await VendorInvoice.find().select('-pdfData').sort({ createdAt: -1 }).lean();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch vendor invoices.' });
  }
};

// PATCH /vendor-invoice/:id/status  (admin)
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'approved', 'paid', 'rejected'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status.' });
    const record = await VendorInvoice.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true }).select('-pdfData').lean();
    if (!record) return res.status(404).json({ error: 'Not found.' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
};

// GET /vendor-invoice/:id/pdf  (admin)
exports.getPdf = async (req, res) => {
  try {
    const record = await VendorInvoice.findById(req.params.id).lean();
    if (!record || !record.pdfData) return res.status(404).json({ error: 'PDF not found.' });
    const buf = Buffer.from(record.pdfData.buffer || record.pdfData);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${record.pdfName || 'vendor-invoice.pdf'}"`);
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch PDF.' });
  }
};
