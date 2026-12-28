import nodemailer from 'nodemailer';

// Per-recipient in-process SMTP cooldown complements endpoint IP rate limits.
const lastOtpSent = new Map();
const COOLDOWN_MS = 60 * 1000;

export async function sendOtpEmail(to, otp, purpose = 'verification') {
  const recipient = String(to).toLowerCase().trim();
  const lastSent = lastOtpSent.get(recipient) || 0;
  const remaining = COOLDOWN_MS - (Date.now() - lastSent);
  if (remaining > 0) {
    const error = new Error('Please wait before requesting another email code.');
    error.status = 429;
    throw error;
  }
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn(`Email is not configured. ${purpose} OTP for ${recipient}: ${otp}`);
  } else {
    const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } });
    await transporter.sendMail({ from: `CodeSchool <${process.env.EMAIL_USER}>`, to: recipient, subject: 'Your CodeSchool verification code', text: `Your ${purpose} code is ${otp}. It expires in 10 minutes.` });
  }
  lastOtpSent.set(recipient, Date.now());
  // Keep the cooldown map bounded during long-running processes.
  if (lastOtpSent.size > 5000) {
    const cutoff = Date.now() - COOLDOWN_MS;
    for (const [key, value] of lastOtpSent) if (value < cutoff) lastOtpSent.delete(key);
  }
}
