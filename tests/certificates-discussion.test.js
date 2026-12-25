'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const certificateService = require('../src/services/certificateService');
const discussionService = require('../src/services/discussionService');
const notificationService = require('../src/services/notificationService');
const progressService = require('../src/services/progressService');
const quizService = require('../src/services/quizService');
const { freshStore, demoActors } = require('./helpers');

function completeCyberCourse(store, student) {
  for (const lessonId of ['lesson_cyber_1', 'lesson_cyber_2', 'lesson_cyber_3']) {
    progressService.markLessonComplete(store, student, lessonId);
  }
  quizService.submitQuiz(store, student, 'quiz_cyber_1', [1, 1, 2]);
}

test('certificate eligibility explains exactly what is missing', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  const before = certificateService.checkEligibility(store, student.id, 'course_cyber');
  assert.equal(before.eligible, false);
  assert.ok(before.reasons.some((reason) => reason.includes('100% is required')));
  assert.ok(before.reasons.some((reason) => reason.includes('quiz')));
  assert.throws(() => certificateService.issueCertificate(store, student, 'course_cyber'), /cannot be issued yet/);
});

test('completing lessons and passing the quiz unlocks a verifiable certificate', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  completeCyberCourse(store, student);
  const eligibility = certificateService.checkEligibility(store, student.id, 'course_cyber');
  assert.equal(eligibility.eligible, true);
  assert.deepEqual(eligibility.reasons, []);
  const certificate = certificateService.issueCertificate(store, student, 'course_cyber');
  assert.match(certificate.verificationCode, /^LMS-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  const again = certificateService.issueCertificate(store, student, 'course_cyber');
  assert.equal(again.id, certificate.id, 'issuing twice returns the same certificate');
  const verified = certificateService.verifyCertificate(store, certificate.verificationCode.toLowerCase());
  assert.equal(verified.valid, true);
  assert.equal(verified.certificate.courseTitle, 'Cybersecurity Foundations');
  assert.equal(certificateService.verifyCertificate(store, 'LMS-0000-0000-0000').valid, false);
});

test('discussion posts support replies and moderation rules', () => {
  const store = freshStore();
  const { instructor, student } = demoActors(store);
  const post = discussionService.createPost(store, student, 'course_cyber', {
    title: 'MFA question',
    body: 'Which authenticator apps do people recommend?',
  });
  const reply = discussionService.createPost(store, instructor, 'course_cyber', {
    title: 'Re: MFA question',
    body: 'Any standards-based TOTP app works well.',
    parentId: post.id,
  });
  const threads = discussionService.listPosts(store, 'course_cyber');
  assert.equal(threads.length, 1);
  assert.equal(threads[0].replies.length, 1);
  assert.equal(threads[0].replies[0].id, reply.id);
  assert.deepEqual(discussionService.deletePost(store, instructor, reply.id), { deleted: true, id: reply.id });
});

test('non-enrolled users cannot join a course discussion', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  assert.throws(
    () => discussionService.createPost(store, student, 'course_networking', { title: 'Hi', body: 'Not enrolled here.' }),
    /Enrol in this course/
  );
});

test('notifications can be listed, counted and marked read', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  notificationService.notify(store, student.id, 'reminder', 'Keep going', 'One lesson left.');
  assert.equal(notificationService.unreadCount(store, student.id), 2);
  const [first] = notificationService.listNotifications(store, student.id, { unreadOnly: true });
  notificationService.markAsRead(store, student.id, first.id);
  assert.equal(notificationService.unreadCount(store, student.id), 1);
  assert.equal(notificationService.markAllAsRead(store, student.id), 1);
  assert.equal(notificationService.unreadCount(store, student.id), 0);
  assert.throws(() => notificationService.markAsRead(store, student.id, 'notification_missing'), /not found/);
});
