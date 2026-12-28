import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProgress, flattenCourseLessons } from '../src/utils/progress.js';

test('progress is calculated from unique completed lesson IDs', () => {
  assert.equal(calculateProgress(4, ['a', 'b']), 50);
  assert.equal(calculateProgress(4, ['a', 'a', 'b']), 50);
});

test('progress reaches 100 only when every lesson is completed', () => {
  assert.equal(calculateProgress(3, ['a', 'b', 'c']), 100);
  assert.equal(calculateProgress(3, ['a', 'b']), 67);
});

test('empty courses have zero progress', () => {
  assert.equal(calculateProgress(0, ['a']), 0);
  assert.equal(calculateProgress(-1, []), 0);
});

test('lesson flattening includes lessons across all modules', () => {
  const course = { modules: [
    { lessons: [{ _id: 'a' }, { _id: 'b' }] },
    { lessons: [{ _id: 'c' }] },
    { lessons: [] }
  ] };
  assert.deepEqual(flattenCourseLessons(course).map(x => x._id), ['a', 'b', 'c']);
});
