import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AdminSession from '../models/AdminSession.js';

export async function protect(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\\s+/i, '');
    if (!token) return res.status(401).json({ message: 'Authentication required' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password -signupOtp -resetOtp');
    if (!user) return res.status(401).json({ message: 'Account not found' });
    req.user = user;
    req.token = token;
    req.jwt = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

export async function adminOnly(req, res, next) {
  try {
    if (!req.user?.isAdmin) return res.status(403).json({ message: 'Admin access required' });
    const adminToken = req.headers['x-admin-token'];
    if (!adminToken || adminToken !== req.token || !req.jwt?.jti) {
      return res.status(401).json({ message: 'Admin session is inactive. Please sign in again.' });
    }
    const session = await AdminSession.findOne({
      jti: req.jwt.jti,
      userId: req.user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    }).select('_id');
    if (!session) return res.status(401).json({ message: 'Admin session is inactive. Please sign in again.' });
    next();
  } catch (error) { next(error); }
}
