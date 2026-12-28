import mongoose from 'mongoose';
const lessonSchema = new mongoose.Schema({ title: String, videoUrl: String, durationMinutes: Number });
const moduleSchema = new mongoose.Schema({ title: String, lessons: [lessonSchema] });
const courseSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, index: true, immutable: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  price: { type: String, required: true },
  badge: String,
  schedule: String,
  certificate: { type: String, default: 'Yes' },
  language: { type: String, default: 'English' },
  classType: { type: String, default: 'Live Classes' },
  image: { type: String, required: true },
  features: [String],
  isHidden: { type: Boolean, default: false },
  modules: [moduleSchema]
}, { timestamps: true });
courseSchema.index({ isHidden: 1, createdAt: -1 });
export default mongoose.model('Course', courseSchema);
