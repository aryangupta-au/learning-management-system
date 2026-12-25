'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const enrolmentService = require('../src/services/enrolmentService');
const progressService = require('../src/services/progressService');
const notificationService = require('../src/services/notificationService');
const { freshStore, demoActors } = require('./helpers');

test('students enrol in published courses and receive a notification', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  const enrolment = enrolmentService.enrol(store, student, 'course_networking');
  assert.equal(enrolment.status, 'active');
  assert.equal(enrolmentService.isEnrolled(store, student.id, 'course_networking'), true);
  const notes = notificationService.listNotifications(store, student.id);
  assert.ok(notes.some((note) => note.type === 'enrolment'));
});

test('duplicate enrolments and draft-course enrolments are rejected', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  assert.throws(() => enrolmentService.enrol(store, student, 'course_cyber'), /already enrolled/);
  assert.throws(() => enrolmentService.enrol(store, student, 'course_draft'), /Only published/);
  assert.throws(() => enrolmentService.enrol(store, student, 'course_missing'), /not found/);
});

test('withdrawing ends the active enrolment and allows re-enrolment', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  enrolmentService.enrol(store, student, 'course_networking');
  const withdrawn = enrolmentService.withdraw(store, student, 'course_networking');
  assert.equal(withdrawn.status, 'withdrawn');
  assert.equal(enrolmentService.isEnrolled(store, student.id, 'course_networking'), false);
  const again = enrolmentService.enrol(store, student, 'course_networking');
  assert.equal(again.status, 'active');
});

test('lesson completion drives percentage progress and the next lesson', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  let result = progressService.markLessonComplete(store, student, 'lesson_cyber_1');
  assert.equal(result.summary.completedLessons, 1);
  assert.equal(result.summary.percent, 33);
  assert.equal(result.summary.nextLessonId, 'lesson_cyber_2');
  result = progressService.markLessonComplete(store, student, 'lesson_cyber_1');
  assert.equal(result.summary.completedLessons, 1, 'completing twice does not double-count');
  progressService.markLessonComplete(store, student, 'lesson_cyber_2');
  result = progressService.markLessonComplete(store, student, 'lesson_cyber_3');
  assert.equal(result.summary.percent, 100);
  assert.equal(result.summary.isComplete, true);
  assert.equal(result.summary.nextLessonId, null);
});

test('progress requires enrolment', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  assert.throws(() => progressService.markLessonComplete(store, student, 'lesson_net_1'), /Enrol in this course/);
});

test('student progress summary aggregates across enrolments', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  progressService.markLessonComplete(store, student, 'lesson_cyber_1');
  progressService.markLessonComplete(store, student, 'lesson_cyber_2');
  progressService.markLessonComplete(store, student, 'lesson_cyber_3');
  const summary = progressService.getStudentProgressSummary(store, student.id);
  assert.equal(summary.enrolledCourses, 1);
  assert.equal(summary.completedCourses, 1);
  assert.equal(summary.averagePercent, 100);
});
