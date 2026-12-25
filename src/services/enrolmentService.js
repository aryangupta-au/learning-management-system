'use strict';

const { ConflictError, NotFoundError, ValidationError } = require('../utils/errors');
const { requireRole } = require('../utils/rbac');
const { nextId, nowIso } = require('../store/inMemoryStore');
const { notify } = require('./notificationService');

function findActiveEnrolment(store, studentId, courseId) {
  return store.enrolments.find(
    (item) => item.studentId === studentId && item.courseId === courseId && item.status === 'active'
  );
}

function isEnrolled(store, studentId, courseId) {
  return Boolean(findActiveEnrolment(store, studentId, courseId));
}

function enrol(store, actor, courseId) {
  requireRole(actor, ['student', 'admin']);
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  if (course.status !== 'published') {
    throw new ValidationError('Only published courses accept enrolments.');
  }
  if (isEnrolled(store, actor.id, courseId)) {
    throw new ConflictError('You are already enrolled in this course.');
  }
  const enrolment = {
    id: nextId(store, 'enrolment'),
    studentId: actor.id,
    courseId,
    status: 'active',
    enrolledAt: nowIso(),
    completedAt: null,
  };
  store.enrolments.push(enrolment);
  notify(store, actor.id, 'enrolment', 'Enrolment confirmed', `You are now enrolled in ${course.title}.`);
  return enrolment;
}

function withdraw(store, actor, courseId) {
  const enrolment = findActiveEnrolment(store, actor.id, courseId);
  if (!enrolment) throw new NotFoundError('Active enrolment');
  enrolment.status = 'withdrawn';
  enrolment.withdrawnAt = nowIso();
  return enrolment;
}

function listEnrolmentsForStudent(store, studentId) {
  return store.enrolments
    .filter((item) => item.studentId === studentId)
    .map((enrolment) => ({
      ...enrolment,
      course: store.courses.find((course) => course.id === enrolment.courseId) || null,
    }))
    .sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt));
}

function listStudentsForCourse(store, courseId) {
  return store.enrolments
    .filter((item) => item.courseId === courseId && item.status === 'active')
    .map((enrolment) => {
      const student = store.users.find((user) => user.id === enrolment.studentId);
      return {
        enrolmentId: enrolment.id,
        enrolledAt: enrolment.enrolledAt,
        student: student
          ? { id: student.id, name: student.name, email: student.email }
          : null,
      };
    });
}

module.exports = { enrol, withdraw, isEnrolled, findActiveEnrolment, listEnrolmentsForStudent, listStudentsForCourse };
