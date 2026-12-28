import crypto from 'node:crypto';

// README specification: SHA-256 using Node's native crypto module.
export function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password), 'utf8').digest('hex');
}

export function verifyPassword(password, storedValue) {
  const candidate = String(password ?? '');
  const stored = String(storedValue ?? '');
  const digest = hashPassword(candidate);
  // Constant-time comparison for current SHA-256 hashes.
  if (/^[a-f0-9]{64}$/i.test(stored)) {
    const a = Buffer.from(digest, 'hex');
    const b = Buffer.from(stored, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  // Backward compatibility required by the README for legacy plain-text accounts.
  return stored.length > 0 && stored === candidate;
}
