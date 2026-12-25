'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const analyticsService = require('../src/services/analyticsService');
const progressService = require('../src/services/progressService');
const quizService = require('../src/services/quizService');
const { createApp } = require('../src/app');
const { freshStore, demoActors, SECRET } = require('./helpers');

test('admin overview summarises the whole platform', () => {
  const store = freshStore();
  const { admin, student } = demoActors(store);
  progressService.markLessonComplete(store, student, 'lesson_cyber_1');
  progressService.markLessonComplete(store, student, 'lesson_cyber_2');
  progressService.markLessonComplete(store, student, 'lesson_cyber_3');
  quizService.submitQuiz(store, student, 'quiz_cyber_1', [1, 1, 2]);
  const overview = analyticsService.getOverview(store, admin);
  assert.equal(overview.totalUsers, 3);
  assert.equal(overview.publishedCourses, 2);
  assert.equal(overview.activeEnrolments, 1);
  assert.equal(overview.completionRatePercent, 100);
  assert.equal(overview.averageQuizPercent, 100);
  assert.throws(() => analyticsService.getOverview(store, student), /requires one of/);
});

test('course and instructor analytics report real activity', () => {
  const store = freshStore();
  const { instructor } = demoActors(store);
  const course = analyticsService.getCourseAnalytics(store, instructor, 'course_cyber');
  assert.equal(course.enrolledStudents, 1);
  assert.equal(course.averageProgressPercent, 0);
  const instructorStats = analyticsService.getInstructorAnalytics(store, instructor, instructor.id);
  assert.equal(instructorStats.totalCourses, 3);
  assert.equal(instructorStats.publishedCourses, 2);
  assert.equal(instructorStats.totalEnrolments, 1);
});

test('API: health, public catalogue and unknown routes', () => {
  const app = createApp({ store: freshStore(), config: { tokenSecret: SECRET } });
  const health = app.handleRequest({ method: 'GET', url: '/health' });
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');
  const catalogue = app.handleRequest({ method: 'GET', url: '/api/courses' });
  assert.equal(catalogue.status, 200);
  assert.equal(catalogue.body.data.length, 2, 'draft courses stay out of the public catalogue');
  assert.equal(catalogue.body.pagination.total, 2);
  const missing = app.handleRequest({ method: 'GET', url: '/api/does-not-exist' });
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, 'NOT_FOUND');
});

test('API: login then an authenticated enrolment and progress flow', () => {
  const app = createApp({ store: freshStore(), config: { tokenSecret: SECRET } });
  const login = app.handleRequest({
    method: 'POST',
    url: '/api/auth/login',
    body: { email: 'student@example.edu.au', password: 'DemoLearn123' },
  });
  assert.equal(login.status, 200);
  const headers = { authorization: `Bearer ${login.body.token}` };
  const me = app.handleRequest({ method: 'GET', url: '/api/auth/me', headers });
  assert.equal(me.body.user.email, 'student@example.edu.au');
  const enrol = app.handleRequest({ method: 'POST', url: '/api/courses/course_networking/enrol', headers });
  assert.equal(enrol.status, 201);
  const complete = app.handleRequest({ method: 'POST', url: '/api/lessons/lesson_net_1/complete', headers });
  assert.equal(complete.status, 200);
  assert.equal(complete.body.summary.percent, 50);
});

test('API: protected routes reject anonymous and bad-token requests', () => {
  const app = createApp({ store: freshStore(), config: { tokenSecret: SECRET } });
  const anonymous = app.handleRequest({ method: 'GET', url: '/api/me/enrolments' });
  assert.equal(anonymous.status, 401);
  const badToken = app.handleRequest({
    method: 'GET',
    url: '/api/me/enrolments',
    headers: { authorization: 'Bearer not-a-real-token' },
  });
  assert.equal(badToken.status, 401);
  const adminOnly = app.handleRequest({ method: 'GET', url: '/api/admin/analytics/overview' });
  assert.equal(adminOnly.status, 401);
});

test('API: certificate verification is public and honest', () => {
  const app = createApp({ store: freshStore(), config: { tokenSecret: SECRET } });
  const result = app.handleRequest({ method: 'GET', url: '/api/certificates/verify/LMS-AAAA-BBBB-CCCC' });
  assert.equal(result.status, 200);
  assert.equal(result.body.valid, false);
});
