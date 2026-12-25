'use strict';

const { ForbiddenError, NotFoundError } = require('../utils/errors');
const { nextId, nowIso } = require('../store/inMemoryStore');
const { isEnrolled } = require('./enrolmentService');

function orderedLessons(store, courseId) {
  const modules = store.modules
    .filter((item) => item.courseId === courseId)
    .sort((a, b) => a.position - b.position);
  const lessons = [];
  for (const moduleRecord of modules) {
    lessons.push(
      ...store.lessons
        .filter((lesson) => lesson.moduleId === moduleRecord.id)
        .sort((a, b) => a.position - b.position)
    );
  }
  return lessons;
}

function markLessonComplete(store, actor, lessonId) {
  const lesson = store.lessons.find((item) => item.id === lessonId);
  if (!lesson) throw new NotFoundError('Lesson');
  if (!isEnrolled(store, actor.id, lesson.courseId)) {
    throw new ForbiddenError('Enrol in this course before recording lesson progress.');
  }
  let progress = store.lessonProgress.find(
    (item) => item.studentId === actor.id && item.lessonId === lessonId
  );
  if (!progress) {
    progress = {
      id: nextId(store, 'progress'),
      studentId: actor.id,
      courseId: lesson.courseId,
      lessonId,
      completedAt: nowIso(),
    };
    store.lessonProgress.push(progress);
  }
  const summary = getCourseProgress(store, actor.id, lesson.courseId);
  if (summary.percent === 100) {
    const enrolment = store.enrolments.find(
      (item) => item.studentId === actor.id && item.courseId === lesson.courseId && item.status === 'active'
    );
    if (enrolment && !enrolment.completedAt) enrolment.completedAt = nowIso();
  }
  return { progress, summary };
}

function getCourseProgress(store, studentId, courseId) {
  const lessons = orderedLessons(store, courseId);
  const completedIds = new Set(
    store.lessonProgress
      .filter((item) => item.studentId === studentId && item.courseId === courseId)
      .map((item) => item.lessonId)
  );
  const completedLessons = lessons.filter((lesson) => completedIds.has(lesson.id)).length;
  const totalLessons = lessons.length;
  const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
  const nextLesson = lessons.find((lesson) => !completedIds.has(lesson.id)) || null;
  return {
    courseId,
    totalLessons,
    completedLessons,
    percent,
    isComplete: totalLessons > 0 && completedLessons === totalLessons,
    nextLessonId: nextLesson ? nextLesson.id : null,
  };
}

function getStudentProgressSummary(store, studentId) {
  const enrolments = store.enrolments.filter(
    (item) => item.studentId === studentId && item.status === 'active'
  );
  const courses = enrolments.map((enrolment) => ({
    courseId: enrolment.courseId,
    ...getCourseProgress(store, studentId, enrolment.courseId),
  }));
  const completedCourses = courses.filter((course) => course.isComplete).length;
  const averagePercent =
    courses.length === 0
      ? 0
      : Math.round(courses.reduce((sum, course) => sum + course.percent, 0) / courses.length);
  return { enrolledCourses: courses.length, completedCourses, averagePercent, courses };
}

module.exports = { orderedLessons, markLessonComplete, getCourseProgress, getStudentProgressSummary };
