/** Return a stable percentage from the number of unique completed lessons. */
export function calculateProgress(totalLessons, completedLessonIds = []) {
  if (!Number.isInteger(totalLessons) || totalLessons <= 0) return 0;
  const completed = Math.min(totalLessons, new Set(completedLessonIds.map(String)).size);
  return Math.round((completed / totalLessons) * 100);
}

export function flattenCourseLessons(course) {
  return (course.modules || []).flatMap(module => module.lessons || []);
}
