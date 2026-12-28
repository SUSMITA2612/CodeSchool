import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { sendOtpEmail } from '../utils/email.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import AdminSession from '../models/AdminSession.js';

const router = Router();
const otpLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many OTP requests. Try again later.' } });
const verifyLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
const makeOtp = () => String(crypto.randomInt(100000, 1000000));
const issueAdminSession = async user => {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ id: user._id, jti }, process.env.JWT_SECRET, { expiresIn: '7d' });
  const decoded = jwt.decode(token);
  await AdminSession.create({ jti, userId: user._id, expiresAt: new Date(decoded.exp * 1000) });
  return token;
};
const sign = user => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = user => ({ id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin });

router.post('/signup', otpLimit, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email || !password || password.length < 8) return res.status(400).json({ message: 'Name, email and password (8+ characters) are required' });
    const normalized = email.toLowerCase().trim();
    if (await User.findOne({ email: normalized })) return res.status(409).json({ message: 'Email is already registered' });
    const otp = makeOtp();
    await User.create({ name: name.trim(), email: normalized, password: hashPassword(password), signupOtp: otp, signupOtpExpiry: new Date(Date.now() + 10 * 60 * 1000) });
    await sendOtpEmail(normalized, otp, 'signup verification');
    res.status(201).json({ message: 'Verification code sent to your email' });
  } catch (error) { res.status(error.status || 500).json({ message: error.message || 'Unable to create account' }); }
});

router.post('/verify-signup', verifyLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim() });
    if (!user || !user.signupOtp || user.signupOtp !== String(req.body.otp) || !user.signupOtpExpiry || user.signupOtpExpiry < Date.now()) {
      if (user) { user.signupOtp = null; user.signupOtpExpiry = null; await user.save(); }
      return res.status(400).json({ message: 'Invalid or expired verification code. A new code is required.' });
    }
    user.signupOtp = null; user.signupOtpExpiry = null; await user.save();
    const token = sign(user);
    res.json({ token, user: publicUser(user) });
  } catch { res.status(500).json({ message: 'Verification failed' }); }
});

router.post('/login', otpLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim() });
    if (!user || !verifyPassword(req.body.password, user.password)) return res.status(401).json({ message: 'Invalid email or password' });
    // Upgrade a legacy plain-text password to the README's SHA-256 format after successful login.
    if (!/^[a-f0-9]{64}$/i.test(user.password)) { user.password = hashPassword(req.body.password); await user.save(); }
    if (user.adminInvitePending) return res.status(403).json({ message: 'Complete your administrator invitation before signing in.' });
    if (user.isAdmin) {
      const otp = makeOtp(); user.resetOtp = otp; user.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); await user.save();
      await sendOtpEmail(user.email, otp, 'admin login');
      return res.json({ requires2FA: true, email: user.email, message: 'Admin verification code sent' });
    }
    const token = sign(user); res.json({ token, user: publicUser(user) });
  } catch (error) { res.status(error.status || 500).json({ message: error.message || 'Login failed' }); }
});

router.post('/verify-2fa', verifyLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim(), isAdmin: true });
    if (!user || !user.resetOtp || user.resetOtp !== String(req.body.otp) || !user.resetOtpExpiry || user.resetOtpExpiry < Date.now()) {
      if (user) { user.resetOtp = null; user.resetOtpExpiry = null; await user.save(); }
      return res.status(400).json({ message: 'Invalid or expired code. Request a new code.' });
    }
    user.resetOtp = null; user.resetOtpExpiry = null; await user.save();
    const token = await issueAdminSession(user);
    res.json({ token, adminToken: token, user: publicUser(user) });
  } catch { res.status(500).json({ message: 'Admin verification failed' }); }
});

router.post('/logout', async (req, res) => {
  try {
    const token = req.headers['x-admin-token'];
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.jti) await AdminSession.updateOne({ jti: decoded.jti, userId: decoded.id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    }
    res.json({ message: 'Signed out' });
  } catch { res.json({ message: 'Signed out' }); }
});

router.post('/send-otp', otpLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim() });
    if (user && req.body.purpose === 'signup' && user.signupOtp) {
      const otp = makeOtp(); user.signupOtp = otp; user.signupOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); await user.save(); await sendOtpEmail(user.email, otp, 'signup verification');
    } else if (user) {
      const otp = makeOtp(); user.resetOtp = otp; user.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); await user.save(); await sendOtpEmail(user.email, otp, 'password reset');
    }
    res.json({ message: 'If the account exists, a code has been sent' });
  } catch (error) { res.status(error.status || 500).json({ message: error.message || 'Could not send code' }); }
});

router.post('/reset-password', verifyLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim() });
    if (!user || !user.resetOtp || user.resetOtp !== String(req.body.otp) || !user.resetOtpExpiry || user.resetOtpExpiry < Date.now()) {
      if (user) { user.resetOtp = null; user.resetOtpExpiry = null; await user.save(); }
      return res.status(400).json({ message: 'Invalid or expired code. Request a new code.' });
    }
    if (!req.body.password || req.body.password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters' });
    user.password = hashPassword(req.body.password); user.resetOtp = null; user.resetOtpExpiry = null; await user.save();
    // Revoke every admin session in the shared database after password reset.
    if (user.isAdmin) await AdminSession.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
    res.json({ message: 'Password updated' });
  } catch { res.status(500).json({ message: 'Password reset failed' }); }
});

router.post('/accept-admin-invite', verifyLimit, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim(), isAdmin: true, adminInvitePending: true });
    if (!user || !user.signupOtp || user.signupOtp !== String(req.body.otp) || !user.signupOtpExpiry || user.signupOtpExpiry < Date.now()) {
      if (user) { user.signupOtp = null; user.signupOtpExpiry = null; await user.save(); }
      return res.status(400).json({ message: 'Invalid or expired invitation code. Ask an administrator to resend the invitation.' });
    }
    if (!req.body.password || req.body.password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters' });
    user.password = hashPassword(req.body.password); user.signupOtp = null; user.signupOtpExpiry = null; user.adminInvitePending = false; await user.save();
    res.json({ message: 'Administrator invitation accepted. You can now sign in.' });
  } catch { res.status(500).json({ message: 'Could not accept administrator invitation' }); }
});

export default router;
