'use strict';

const { NotFoundError, ValidationError } = require('../utils/errors');
const { generateCertificateCode } = require('../utils/security');
const { nextId, nowIso } = require('../store/inMemoryStore');
const { isEnrolled } = require('./enrolmentService');
const { getCourseProgress } = require('./progressService');
const { hasPassedCourseQuiz } = require('./quizService');
const { notify } = require('./notificationService');

/**
 * Certificate eligibility rules (documented in docs/architecture.md):
 *  1. The student holds an active enrolment.
 *  2. Every lesson in the course is complete (100% progress).
 *  3. Every quiz in the course has at least one passing attempt.
 */
function checkEligibility(store, studentId, courseId) {
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  const reasons = [];
  if (!isEnrolled(store, studentId, courseId)) reasons.push('No active enrolment for this course.');
  const progress = getCourseProgress(store, studentId, courseId);
  if (!progress.isComplete) {
    reasons.push(`Lesson progress is ${progress.percent}%; 100% is required.`);
  }
  if (!hasPassedCourseQuiz(store, studentId, courseId)) {
    reasons.push('At least one course quiz has not been passed yet.');
  }
  return { eligible: reasons.length === 0, reasons, progress };
}

function issueCertificate(store, actor, courseId) {
  const existing = store.certificates.find(
    (item) => item.studentId === actor.id && item.courseId === courseId
  );
  if (existing) return existing;
  const { eligible, reasons } = checkEligibility(store, actor.id, courseId);
  if (!eligible) {
    throw new ValidationError(`Certificate cannot be issued yet: ${reasons.join(' ')}`, reasons);
  }
  const course = store.courses.find((item) => item.id === courseId);
  const certificate = {
    id: nextId(store, 'certificate'),
    studentId: actor.id,
    courseId,
    courseTitle: course.title,
    verificationCode: generateCertificateCode(actor.id, courseId),
    issuedAt: nowIso(),
  };
  store.certificates.push(certificate);
  notify(
    store,
    actor.id,
    'certificate',
    'Certificate issued',
    `Your certificate for ${course.title} is ready. Verification code: ${certificate.verificationCode}.`
  );
  return certificate;
}

function verifyCertificate(store, verificationCode) {
  const certificate = store.certificates.find(
    (item) => item.verificationCode === String(verificationCode || '').toUpperCase()
  );
  if (!certificate) return { valid: false, certificate: null };
  const student = store.users.find((user) => user.id === certificate.studentId);
  return {
    valid: true,
    certificate: {
      ...certificate,
      studentName: student ? student.name : 'Unknown learner',
    },
  };
}

function listCertificatesForStudent(store, studentId) {
  return store.certificates.filter((item) => item.studentId === studentId);
}

module.exports = { checkEligibility, issueCertificate, verifyCertificate, listCertificatesForStudent };
