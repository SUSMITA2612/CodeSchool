import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { getCoursesCache, setCoursesCache, invalidateCoursesCache } from '../src/utils/cache.js';

test('SHA-256 password hashes verify and do not equal the original password', () => {
  const hash = hashPassword('correct horse battery staple');
  assert.equal(hash.length, 64);
  assert.notEqual(hash, 'correct horse battery staple');
  assert.equal(verifyPassword('correct horse battery staple', hash), true);
  assert.equal(verifyPassword('wrong password', hash), false);
});

test('legacy plain-text passwords are accepted for compatibility', () => {
  assert.equal(verifyPassword('legacy-password', 'legacy-password'), true);
  assert.equal(verifyPassword('wrong', 'legacy-password'), false);
});

test('course cache can be set and invalidated', () => {
  const value = [{ slug: 'test-course' }];
  setCoursesCache(value);
  assert.deepEqual(getCoursesCache(), value);
  invalidateCoursesCache();
  assert.equal(getCoursesCache(), null);
});
