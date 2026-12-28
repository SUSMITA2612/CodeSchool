import mongoose from 'mongoose';

const adminSessionSchema = new mongoose.Schema({
  jti: { type: String, required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

// MongoDB automatically removes expired sessions; authorization also checks expiresAt.
adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
adminSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });

export default mongoose.model('AdminSession', adminSessionSchema);
