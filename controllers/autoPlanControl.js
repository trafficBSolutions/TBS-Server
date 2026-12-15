const PlanUser = require('../models/planuser');
const { transporter } = require('../utils/emailConfig'); // uses EMAIL_USER
const myEmail = 'tbsolutions9@gmail.com';
const userEmail = 'tbsolutions4@gmail.com';
const mainEmail = 'tbsolutions3@gmail.com';
const foreemail = 'tbsolutions55@gmail.com';
const foremanmail = 'tbsolutions77@gmail.com';
const damienemail = 'tbsolutions14@gmail.com';
const wilton = 'tbsolutions81@gmail.com';
const submitPlan = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            company,
            project,
            address,
            city,
            state,
            zip,
            message,
            terms
        } = req.body;
        let structure;

        if (req.files['structure']) {
            structure = req.files['structure'][0].filename;
        }
        const isValidEmail = /\S+@\S+\.\S+/.test(email);
        if (!isValidEmail) {
            return res.status(400).json({
                error: "Invalid email address"
            });
        }

        const newUser = await PlanUser.create({
            name,
            company,
            email,
            phone,
            company,
            project,
            address,
            city,
            state,
            zip,
            structure: structure,
            message,
            terms
        });
        const attachments = [];
        if (structure) {
          attachments.push({ filename: structure, path: `./files/${structure}` });
        }
        
        const mailOptions = {
            from: 'Traffic & Barrier Solutions LLC <tbsolutions9@gmail.com>',
            to: email,
            bcc: [{ name: 'Traffic & Barrier Solutions, LLC', address: myEmail },
                { name: 'Carson Speer', address: userEmail }, // Add the second Gmail address to BCC
                { name: 'Bryson Davis', address: mainEmail },
        { name: 'Jonkell Tolbert', address: foreemail },
        { name: 'Salvador Gonzalez', address: foremanmail},
        { name: 'Damien Diskey', address: damienemail},
                  {name: 'Wilton Schweitzer', address: wilton}
               ],
            subject: 'TRAFFIC CONTROL PLAN REQUEST',
            html: `
<html>
<body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#e7e7e7;color:#000;">
  <div style="max-width:640px;margin:auto;background:#fff;padding:24px;border-radius:8px;">
    <div style="background:#efad76;border-radius:6px;margin:0 0 20px;padding:14px 20px;display:table;width:100%;box-sizing:border-box;">
      <div style="display:table-cell;vertical-align:middle;width:130px;">
        <img src="https://tbs-server.onrender.com/public/TBS%20New%20logo.svg" alt="TBS" width="120" style="display:block;" />
      </div>
      <div style="display:table-cell;vertical-align:middle;text-align:right;">
        <div style="color:#fff;font-size:18px;font-weight:800;">TRAFFIC CONTROL PLAN REQUEST</div>
        <div style="color:rgba(255,255,255,0.85);font-size:14px;margin-top:4px;">${name}</div>
      </div>
    </div>
    <div style="background:#f9f9f9;padding:14px;border-radius:6px;margin-bottom:20px;">
      <p style="margin:4px 0;">Hi <strong>${name}</strong>, your plan has been submitted!</p>
      <p style="margin:4px 0;">If you have any questions or concerns, please call <strong>(706) 263-0175</strong>.</p>
    </div>
    <h3 style="background:#17365D;color:#fff;padding:8px 12px;border-radius:4px;margin:0 0 10px;">Summary</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;width:50%;">Coordinator</td><td style="padding:6px 10px;border:1px solid #ddd;">${name}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Email</td><td style="padding:6px 10px;border:1px solid #ddd;">${email}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Phone</td><td style="padding:6px 10px;border:1px solid #ddd;">${phone}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Company</td><td style="padding:6px 10px;border:1px solid #ddd;">${company}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Job/Project Number</td><td style="padding:6px 10px;border:1px solid #ddd;">${project}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Job Site Address</td><td style="padding:6px 10px;border:1px solid #ddd;">${address}, ${city}, ${state} ${zip}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Terms & Conditions</td><td style="padding:6px 10px;border:1px solid #ddd;">${terms}</td></tr>
      ${message ? `<tr><td style="padding:6px 10px;border:1px solid #ddd;font-weight:bold;">Message</td><td style="padding:6px 10px;border:1px solid #ddd;">${message}</td></tr>` : ''}
    </table>
    <div style="text-align:center;border-top:2px solid #17365D;padding-top:16px;margin-top:24px;">
      <p style="margin:4px 0;font-weight:bold;">Traffic &amp; Barrier Solutions, LLC</p>
      <p style="margin:4px 0;">1995 Dews Pond Rd SE, Calhoun, GA 30701 &nbsp;|&nbsp; (706) 263-0175</p>
      <p style="margin:4px 0;"><a href="http://www.trafficbarriersolutions.com">www.trafficbarriersolutions.com</a></p>
    </div>
  </div>
</body>
</html>
            `,
            attachments
          };

        if (structure) {
            mailOptions.attachments.push({
                filename: structure,
                path: `./files/${structure}`
            });
        }
        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                console.error('Error sending email notification:', error);
            } else {
                console.log('Email notification sent:', info.response);
            }
        });

        const response = {
            message: 'Plan submitted successfully',
            newUser: newUser // Include the newUser object in the response
        };
        
        res.status(201).json(response);
        
    } catch (error) {
        console.error('Error submitting plan:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    submitPlan
};
