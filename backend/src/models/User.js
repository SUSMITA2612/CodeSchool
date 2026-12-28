import mongoose from 'mongoose';
const purchaseSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  progress: { type: Number, default: 0, min: 0, max: 100 },
  completedLessonIds: [{ type: mongoose.Schema.Types.ObjectId }],
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
  enrolledAt: { type: Date, default: Date.now }
});
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
  adminInvitePending: { type: Boolean, default: false },
  adminInvitedBy: { type: String, default: null },
  signupOtp: { type: String, default: null },
  signupOtpExpiry: { type: Date, default: null },
  resetOtp: { type: String, default: null },
  resetOtpExpiry: { type: Date, default: null },
  purchasedCourses: [purchaseSchema]
}, { timestamps: true });
userSchema.index({ email: 1 });
export default mongoose.model('User', userSchema);
