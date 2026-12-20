// Nodemailer wrapper. If SMTP is not configured, emails are printed to the terminal
// so the whole app (verification, reminders, password reset) still works during development.
const nodemailer = require('nodemailer');

let transporter;
const smtpReady = !!process.env.SMTP_HOST;

if (smtpReady) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
} else {
  transporter = nodemailer.createTransport({ jsonTransport: true });
}

async function sendMail(to, subject, html) {
  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || 'SkillCircle <no-reply@skillcircle.local>',
      to, subject, html,
    });
    if (!smtpReady) {
      console.log(`\n[email] To: ${to}\n[email] Subject: ${subject}\n[email] ${html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n`);
    }
    return info;
  } catch (err) {
    console.error('[email] failed:', err.message);
  }
}

module.exports = { sendMail };
