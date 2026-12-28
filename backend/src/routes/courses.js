import { Router } from 'express';
import Course from '../models/Course.js';
import { getCoursesCache, setCoursesCache } from '../utils/cache.js';
import { protect } from '../middleware/auth.js';
const router = Router();
router.get('/me/certificate/:courseId', protect, async (req, res) => {
  try {
    const user = await req.user.populate('purchasedCourses.courseId');
    const enrollment = user.purchasedCourses.find(item => String(item.courseId?._id) === String(req.params.courseId));
    if (!enrollment) return res.status(404).json({ message: 'Course enrollment not found' });
    if (!enrollment.completed && enrollment.progress < 100) return res.status(403).json({ message: 'Complete the course to access your certificate' });
    res.json({ studentName: user.name, courseTitle: enrollment.courseId.title, completedAt: enrollment.completedAt || enrollment.enrolledAt, certificateId: `CS-${String(user._id).slice(-6).toUpperCase()}-${String(enrollment.courseId._id).slice(-6).toUpperCase()}` });
  } catch { res.status(500).json({ message: 'Could not generate certificate' }); }
});
router.get('/me/enrolled', protect, async (req, res) => {
  try { const user = await req.user.populate('purchasedCourses.courseId'); res.json(user.purchasedCourses); }
  catch { res.status(500).json({ message: 'Could not load enrolled courses' }); }
});
router.get('/', async (req, res) => {
  try { const cached = getCoursesCache(); if (cached) return res.json(cached); const courses = await Course.find({ isHidden: false }).sort({ createdAt: -1 }).lean(); setCoursesCache(courses); res.json(courses); }
  catch { res.status(500).json({ message: 'Could not load courses' }); }
});
router.get('/:slug', async (req, res) => {
  try { const course = await Course.findOne({ slug: req.params.slug, isHidden: false }).lean(); if (!course) return res.status(404).json({ message: 'Course not found' }); res.json(course); }
  catch { res.status(500).json({ message: 'Could not load course' }); }
});
export default router;
