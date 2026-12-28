import { Router } from 'express';
import mongoose from 'mongoose';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { calculateProgress, flattenCourseLessons } from '../utils/progress.js';

const router = Router();
router.post('/:courseId/lessons/:lessonId/complete', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.courseId) || !mongoose.isValidObjectId(req.params.lessonId)) {
      return res.status(400).json({ message: 'Invalid course or lesson ID' });
    }
    const course = await Course.findById(req.params.courseId).select('modules');
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const lessons = flattenCourseLessons(course);
    const lessonExists = lessons.some(lesson => String(lesson._id) === req.params.lessonId);
    if (!lessonExists) return res.status(404).json({ message: 'Lesson does not belong to this course' });

    const user = await User.findOne({ _id: req.user._id, 'purchasedCourses.courseId': course._id });
    if (!user) return res.status(403).json({ message: 'Enroll in this course before completing lessons' });
    const enrollment = user.purchasedCourses.find(item => String(item.courseId) === String(course._id));
    if (!enrollment.completedLessonIds.some(id => String(id) === req.params.lessonId)) {
      enrollment.completedLessonIds.push(new mongoose.Types.ObjectId(req.params.lessonId));
    }
    const completedIds = enrollment.completedLessonIds.map(String);
    enrollment.progress = calculateProgress(lessons.length, completedIds);
    enrollment.completed = lessons.length > 0 && enrollment.progress === 100;
    enrollment.completedAt = enrollment.completed ? (enrollment.completedAt || new Date()) : null;
    await user.save();

    res.json({
      courseId: String(course._id),
      completedLessonIds: completedIds,
      completedLessons: completedIds.length,
      totalLessons: lessons.length,
      progress: enrollment.progress,
      completed: enrollment.completed,
      completedAt: enrollment.completedAt
    });
  } catch (error) {
    console.error('Lesson completion failed:', error);
    res.status(500).json({ message: 'Could not update lesson progress' });
  }
});

export default router;
