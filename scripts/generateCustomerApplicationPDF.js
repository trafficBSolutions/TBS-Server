const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '../../TBS-main/TBS-main/public/TBS_New_Customer_Application.pdf');

const ORANGE = '#EC4D07';
const DARK   = '#1a1a1a';
const GRAY   = '#555555';
const LGRAY  = '#888888';
const LINE   = '#cccccc';
const BG     = '#f5f5f5';
const WHITE  = '#ffffff';

const doc = new PDFDocument({
  size: 'LETTER',
  margins: { top: 0, bottom: 0, left: 0, right: 0 },
  autoFirstPage: true,
  info: { Title: 'TBS New Customer & Credit Application', Author: 'Traffic & Barrier Solutions, LLC' }
});

const stream = fs.createWriteStream(OUT);
doc.pipe(stream);

const PW = 612;
const PH = 792;
const LX = 48;
const RX = PW - 48;
const CW = RX - LX;

// ─── drawing helpers ─────────────────────────────────────────────────────────

function pageHeader(subtitle) {
  doc.rect(0, 0, PW, 50).fill(DARK);
  doc.rect(0, 50, PW, 3).fill(ORANGE);
  doc.fontSize(13).fillColor(WHITE).font('Helvetica-Bold')
     .text('TRAFFIC & BARRIER SOLUTIONS, LLC', LX, 12, { lineBreak: false });
  doc.fontSize(7.5).fillColor(ORANGE).font('Helvetica')
     .text(subtitle, LX, 30, { lineBreak: false });
}

function sectionBar(label, y) {
  doc.rect(LX, y, CW, 16).fill(DARK);
  doc.fontSize(7.5).fillColor(WHITE).font('Helvetica-Bold')
     .text(label.toUpperCase(), LX + 6, y + 4.5, { lineBreak: false });
  return y + 16;
}

function label(text, x, y, w) {
  doc.fontSize(6.5).fillColor(LGRAY).font('Helvetica')
     .text(text, x, y, { width: w, lineBreak: false });
}

function inputBox(x, y, w, h) {
  doc.rect(x, y, w, h).strokeColor(LINE).lineWidth(0.5).stroke();
}

function field(text, x, y, w, h = 18) {
  label(text, x, y, w);
  inputBox(x, y + 8, w, h);
  return h + 8; // height consumed
}

function row2(a, b, x, y, w, gap = 8, h = 18) {
  const fw = (w - gap) / 2;
  field(a, x, y, fw, h);
  field(b, x + fw + gap, y, fw, h);
  return h + 8;
}

function row3(a, b, c, x, y, w, h = 18) {
  const gap = 6;
  const fw = (w - gap * 2) / 3;
  field(a, x, y, fw, h);
  field(b, x + fw + gap, y, fw, h);
  field(c, x + fw * 2 + gap * 2, y, fw, h);
  return h + 8;
}

function cb(text, x, y) {
  doc.rect(x, y, 7, 7).strokeColor(GRAY).lineWidth(0.5).stroke();
  doc.fontSize(7).fillColor(DARK).font('Helvetica')
     .text(text, x + 10, y + 0.5, { lineBreak: false });
}

function hRule(y, color = LINE) {
  doc.moveTo(LX, y).lineTo(RX, y).strokeColor(color).lineWidth(0.5).stroke();
}

function pageFooter(pageNum, total) {
  const fy = PH - 22;
  hRule(fy, ORANGE);
  doc.fontSize(6.5).fillColor(LGRAY).font('Helvetica')
     .text(
       `TBS | Confidential customer account information  |  Page ${pageNum} of ${total}  |  trafficandbarriersolutions.ap@gmail.com  |  (706) 263-0175`,
       LX, fy + 5, { width: CW, align: 'center', lineBreak: false }
     );
}

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 1
// ═══════════════════════════════════════════════════════════════════════════

pageHeader('723 N Wall St, Calhoun, GA 30701  |  trafficbarriersolutions.com');

// Title block
doc.rect(LX, 60, CW, 30).fill(BG);
doc.fontSize(12).fillColor(DARK).font('Helvetica-Bold')
   .text('New Customer & Credit Application', LX + 8, 65, { lineBreak: false });
doc.fontSize(7).fillColor(GRAY).font('Helvetica')
   .text(
     'Complete all applicable sections and return both pages with a signed IRS Form W-9. Information will be used to establish your customer account and evaluate trade credit.',
     LX + 8, 79, { width: CW - 16, lineBreak: false }
   );

let Y = 98;
const GAP = 6; // gap between fields

// ── 01 Company Information ──────────────────────────────────────────────────
Y = sectionBar('01  Company Information', Y) + GAP;

Y += row2('Legal Company Name', 'DBA (if applicable)', LX, Y, CW) + GAP;
Y += field('Billing Street Address', LX, Y, CW) + GAP;
Y += row3('City', 'State', 'ZIP', LX, Y, CW) + GAP;
Y += row2('Main Phone', 'Company Email', LX, Y, CW) + GAP;
Y += row2('Primary Contact / Title', 'Phone / Email', LX, Y, CW) + GAP;
Y += row2('Type of Business', 'Years in Business', LX, Y, CW) + GAP + 4;

// ── 02 Accounts Payable ─────────────────────────────────────────────────────
Y = sectionBar('02  Accounts Payable', Y) + GAP;

Y += row2('Accounts Payable Contact Name', 'Direct Phone', LX, Y, CW) + GAP;
Y += row2('Invoice Delivery Email', 'Alternate Email', LX, Y, CW) + GAP;

// PO required + credit limit
label('Purchase Order Required?', LX, Y, 130);
cb('Yes', LX, Y + 9);
cb('No',  LX + 34, Y + 9);
field('Requested Credit Limit (optional)', LX + CW / 2 + 4, Y, CW / 2 - 4);
Y += 26 + GAP;

Y += field('Special Billing Instructions / Portal Requirements', LX, Y, CW, 26) + GAP + 4;

// ── 03 Trade Credit References ──────────────────────────────────────────────
Y = sectionBar('03  Trade Credit References', Y) + 4;
doc.fontSize(7).fillColor(GRAY).font('Helvetica')
   .text('Provide three suppliers or service providers with whom your company has an established payment history.', LX, Y, { width: CW });
Y += 12;

for (let i = 1; i <= 3; i++) {
  doc.fontSize(7).fillColor(ORANGE).font('Helvetica-Bold')
     .text(`Reference ${i}`, LX, Y);
  Y += 9;
  Y += row2('Company Name', 'Contact Name', LX, Y, CW) + GAP;
  Y += row2('Phone', 'Email', LX, Y, CW) + (i < 3 ? GAP + 2 : 0);
}

pageFooter(1, 2);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 2
// ═══════════════════════════════════════════════════════════════════════════

doc.addPage({ size: 'LETTER', margins: { top: 0, bottom: 0, left: 0, right: 0 } });

pageHeader('Payment Setup & Agreement');

// Legal name field at top of page 2
doc.rect(LX, 60, CW, 26).fill(BG);
label('Legal Company Name', LX + 6, 64, CW - 12);
inputBox(LX + 6, 72, CW - 12, 10);

Y = 96;

// ── 04 Preferred Payment Method ─────────────────────────────────────────────
Y = sectionBar('04  Preferred Payment Method', Y) + 10;

cb('Check', LX, Y);
cb('Credit / Debit Card', LX + 70, Y);
cb('ACH / Direct Deposit', LX + 180, Y);
Y += 14;

doc.fontSize(7).fillColor(GRAY).font('Helvetica')
   .text(
     'For card payments, request a secure payment link. Do not provide card numbers on this form. For ACH payments initiated by your company, request our verified remittance instructions.',
     LX, Y, { width: CW }
   );
Y += 20 + GAP + 4;

// ── 05 ACH Banking Information ──────────────────────────────────────────────
Y = sectionBar('05  ACH Banking Information (if applicable)', Y) + 4;

doc.fontSize(7).fillColor(GRAY).font('Helvetica')
   .text(
     'Complete only if arranging ACH debit payments with TBS. Submit banking details through an agreed secure channel, not ordinary email. This section does not authorize withdrawals. A separate ACH authorization is required.',
     LX, Y, { width: CW }
   );
Y += 22;

Y += row2('Bank Name', 'Account Holder Name', LX, Y, CW) + GAP;
Y += row2('ABA Routing Number', 'Account Number', LX, Y, CW) + GAP;

label('Account Type', LX, Y, 100);
cb('Checking', LX, Y + 9);
cb('Savings',  LX + 56, Y + 9);
field('Bank Contact / Phone (optional)', LX + CW / 2 + 4, Y, CW / 2 - 4);
Y += 26 + GAP + 4;

// ── 06 Required Documentation ───────────────────────────────────────────────
Y = sectionBar('06  Required Documentation', Y) + 10;

cb('Completed and signed IRS Form W-9 attached', LX, Y);
cb('Separate ACH authorization, if applicable',  LX + CW / 2, Y);
Y += 20 + GAP + 4;

// ── 07 Payment Terms & Agreement ────────────────────────────────────────────
Y = sectionBar('07  Payment Terms and Customer Agreement', Y) + 6;

doc.rect(LX, Y, CW, 68).fill('#fff8f5');
doc.rect(LX, Y, 3, 68).fill(ORANGE);

doc.fontSize(7).fillColor(DARK).font('Helvetica-Bold')
   .text('Payment due upon receipt.', LX + 10, Y + 6, { continued: true })
   .font('Helvetica').fillColor(GRAY)
   .text(' All invoices are payable upon receipt. If payment is not received within 30 calendar days after receipt of the invoice, a late charge of 2.5% will be added to the outstanding unpaid balance, subject to applicable law.', { width: CW - 16 });

doc.fontSize(7).fillColor(GRAY).font('Helvetica')
   .text(
     'The customer agrees to pay for authorized services and to notify TBS promptly of any billing discrepancies or changes to billing information. TBS may review credit references and approve, limit, or decline trade credit.',
     LX + 10, Y + 28, { width: CW - 16 }
   );

doc.fontSize(7).fillColor(DARK).font('Helvetica-Bold')
   .text(
     'By signing below, I certify that the information provided is accurate, authorize TBS to contact the listed trade references, and confirm that I am authorized to accept these payment terms on behalf of the company.',
     LX + 10, Y + 50, { width: CW - 16 }
   );

Y += 76 + GAP;

// Signature block
const sigW = (CW - 8) * 0.6;
const dateW = CW - sigW - 8;

Y += field('Authorized Representative – Printed Name', LX, Y, sigW) + GAP;

// Signature line (hand-drawn style)
label('Signature', LX, Y, sigW);
doc.moveTo(LX, Y + 20).lineTo(LX + sigW, Y + 20).strokeColor(DARK).lineWidth(0.8).stroke();

label('Date', LX + sigW + 8, Y, dateW);
doc.moveTo(LX + sigW + 8, Y + 20).lineTo(RX, Y + 20).strokeColor(DARK).lineWidth(0.8).stroke();

Y += 28 + GAP;

label('Title', LX, Y, sigW);
doc.moveTo(LX, Y + 20).lineTo(LX + sigW, Y + 20).strokeColor(DARK).lineWidth(0.8).stroke();

pageFooter(2, 2);

doc.end();

stream.on('finish', () => {
  const size = fs.statSync(OUT).size;
  console.log(`PDF written: ${OUT}`);
  console.log(`Size: ${(size / 1024).toFixed(1)} KB`);
});

stream.on('error', (err) => {
  console.error('Stream error:', err);
});
