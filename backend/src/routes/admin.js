import { Router } from 'express';
import crypto from 'node:crypto';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Order from '../models/Order.js';
import { protect, adminOnly } from '../middleware/auth.js';
import AdminSession from '../models/AdminSession.js';
import { invalidateCoursesCache } from '../utils/cache.js';
import { hashPassword } from '../utils/password.js';
import { sendOtpEmail } from '../utils/email.js';
const router = Router(); router.use(protect, adminOnly);

router.get('/users', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const [users, total] = await Promise.all([User.find().select('-password -signupOtp -resetOtp').populate('purchasedCourses.courseId', 'title').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments()]);
  res.json({ users, total, page, pages: Math.ceil(total / limit) });
});

router.post('/users/:userId/revoke-sessions', async (req, res) => {
  const target = await User.findById(req.params.userId).select('_id isAdmin');
  if (!target || !target.isAdmin) return res.status(404).json({ message: 'Administrator not found' });
  if (String(target._id) === String(req.user._id)) return res.status(400).json({ message: 'Use logout to revoke your own current session' });
  const result = await AdminSession.updateMany({ userId: target._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  res.json({ message: 'Administrator sessions revoked across all application instances', revoked: result.modifiedCount });
});

router.get('/courses', async (req, res) => res.json(await Course.find().sort({ createdAt: -1 })));
router.post('/courses', async (req, res) => {
  try { const slug = String(req.body.slug || req.body.title || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); const course = await Course.create({ ...req.body, slug }); invalidateCoursesCache(); res.status(201).json(course); }
  catch (error) { res.status(400).json({ message: error.message }); }
});
router.put('/courses/:id', async (req, res) => {
  try { const updates = { ...req.body }; delete updates.slug; const course = await Course.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }); if (!course) return res.status(404).json({ message: 'Course not found' }); invalidateCoursesCache(); res.json(course); }
  catch (error) { res.status(400).json({ message: error.message }); }
});
router.delete('/courses/:id', async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id); if (!course) return res.status(404).json({ message: 'Course not found' });
  await User.updateMany({}, { $pull: { purchasedCourses: { courseId: course._id } } }); invalidateCoursesCache(); res.json({ message: 'Course deleted' });
});
router.get('/orders', async (req, res) => res.json(await Order.find().populate('userId', 'name email').populate('courseIds', 'title').sort({ createdAt: -1 }).limit(200)));
router.get('/stats', async (req, res) => {
  const [users, courses, orders, revenue] = await Promise.all([User.countDocuments(), Course.countDocuments({ isHidden: false }), Order.countDocuments({ status: 'success' }), Order.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }])]);
  res.json({ users, courses, orders, revenue: revenue[0]?.total || 0 });
});

// Invitation workflow for the adminInvitePending/adminInvitedBy fields in the README schema.
router.post('/invitations', async (req, res) => {
  try {
    const email = req.body.email?.toLowerCase().trim(); const name = req.body.name?.trim() || 'Administrator';
    if (!email) return res.status(400).json({ message: 'Email is required' });
    if (await User.findOne({ email })) return res.status(409).json({ message: 'An account with this email already exists' });
    const otp = String(crypto.randomInt(100000, 1000000));
    const temporaryPassword = crypto.randomBytes(32).toString('hex');
    await User.create({ name, email, password: hashPassword(temporaryPassword), isAdmin: true, adminInvitePending: true, adminInvitedBy: String(req.user._id), signupOtp: otp, signupOtpExpiry: new Date(Date.now() + 10 * 60 * 1000) });
    await sendOtpEmail(email, otp, 'administrator invitation');
    res.status(201).json({ message: 'Administrator invitation sent' });
  } catch (error) { res.status(error.status || 500).json({ message: error.message || 'Could not send invitation' }); }
});

export default router;
