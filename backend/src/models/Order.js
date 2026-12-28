import mongoose from 'mongoose';
const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true, immutable: true },
  courseIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }], immutable: true },
  totalAmount: { type: Number, required: true, immutable: true },
  currency: { type: String, default: 'INR', immutable: true },
  status: { type: String, enum: ['success', 'failed', 'pending'], default: 'success', immutable: true }
}, { timestamps: true });
orderSchema.index({ userId: 1, createdAt: -1 });
export default mongoose.model('Order', orderSchema);
