import { Router } from 'express';
import mongoose from 'mongoose';
import Course from '../models/Course.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.post('/', protect, async (req, res) => {
  const session = await mongoose.startSession();
  try {
    if (req.body.email && req.body.email.toLowerCase().trim() !== req.user.email) return res.status(403).json({ message: 'Checkout email must match the signed-in account' });
    const requested = req.body.courseIds;
    if (!Array.isArray(requested) || requested.length === 0 || requested.some(id => !mongoose.isValidObjectId(id))) return res.status(400).json({ message: 'Provide valid course IDs' });
    const ids = [...new Set(requested.map(String))];
    let result;
    await session.withTransaction(async () => {
      const [user, courses] = await Promise.all([
        User.findById(req.user._id).session(session),
        Course.find({ _id: { $in: ids }, isHidden: false }).session(session)
      ]);
      if (!user) throw new Error('User account not found');
      if (courses.length !== ids.length) throw new Error('One or more courses are unavailable');
      const owned = new Set(user.purchasedCourses.map(p => String(p.courseId)));
      const fresh = courses.filter(course => !owned.has(String(course._id)));
      if (fresh.length !== ids.length) throw new Error('You already own one or more selected courses');
      const total = fresh.reduce((sum, course) => sum + Number(course.price), 0);
      const [order] = await Order.create([{ userId: user._id, courseIds: fresh.map(c => c._id), totalAmount: total, currency: 'INR', status: 'success' }], { session });
      user.purchasedCourses.push(...fresh.map(course => ({ courseId: course._id })));
      await user.save({ session });
      result = { order, purchasedCourses: fresh };
    });
    res.status(201).json({ message: 'Enrollment successful', ...result });
  } catch (error) { res.status(400).json({ message: error.message || 'Checkout failed' }); }
  finally { await session.endSession(); }
});
export default router;
