'use strict';

const { NotFoundError } = require('../utils/errors');
const { requireRole, requireOwnerOrAdmin } = require('../utils/rbac');
const { getCourseProgress } = require('./progressService');

function average(values) {
  if (values.length === 0) return 0;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

function getOverview(store, actor) {
  requireRole(actor, ['admin']);
  const activeEnrolments = store.enrolments.filter((item) => item.status === 'active');
  const completedEnrolments = activeEnrolments.filter((item) => item.completedAt);
  return {
    totalUsers: store.users.length,
    students: store.users.filter((user) => user.role === 'student').length,
    instructors: store.users.filter((user) => user.role === 'instructor').length,
    totalCourses: store.courses.length,
    publishedCourses: store.courses.filter((course) => course.status === 'published').length,
    activeEnrolments: activeEnrolments.length,
    completionRatePercent:
      activeEnrolments.length === 0
        ? 0
        : Math.round((completedEnrolments.length / activeEnrolments.length) * 100),
    quizAttempts: store.quizAttempts.length,
    averageQuizPercent: average(store.quizAttempts.map((attempt) => attempt.percent)),
    assignmentSubmissions: store.assignmentSubmissions.length,
    certificatesIssued: store.certificates.length,
  };
}

function getCourseAnalytics(store, actor, courseId) {
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  requireOwnerOrAdmin(actor, course.instructorId);
  const enrolments = store.enrolments.filter(
    (item) => item.courseId === courseId && item.status === 'active'
  );
  const progressValues = enrolments.map(
    (enrolment) => getCourseProgress(store, enrolment.studentId, courseId).percent
  );
  const attempts = store.quizAttempts.filter((attempt) => attempt.courseId === courseId);
  const submissions = store.assignmentSubmissions.filter((item) => item.courseId === courseId);
  return {
    courseId,
    title: course.title,
    enrolledStudents: enrolments.length,
    averageProgressPercent: average(progressValues),
    completedStudents: progressValues.filter((value) => value === 100).length,
    quizAttempts: attempts.length,
    quizPassRatePercent:
      attempts.length === 0
        ? 0
        : Math.round((attempts.filter((attempt) => attempt.passed).length / attempts.length) * 100),
    averageQuizPercent: average(attempts.map((attempt) => attempt.percent)),
    assignmentSubmissions: submissions.length,
    gradedSubmissions: submissions.filter((item) => item.status === 'graded').length,
    certificatesIssued: store.certificates.filter((item) => item.courseId === courseId).length,
  };
}

function getInstructorAnalytics(store, actor, instructorId) {
  if (actor.role !== 'admin' && actor.id !== instructorId) {
    requireRole(actor, ['admin']);
  }
  const courses = store.courses.filter((course) => course.instructorId === instructorId);
  return {
    instructorId,
    totalCourses: courses.length,
    publishedCourses: courses.filter((course) => course.status === 'published').length,
    totalEnrolments: store.enrolments.filter((enrolment) =>
      courses.some((course) => course.id === enrolment.courseId)
    ).length,
    courses: courses.map((course) => ({
      courseId: course.id,
      title: course.title,
      status: course.status,
      enrolledStudents: store.enrolments.filter(
        (enrolment) => enrolment.courseId === course.id && enrolment.status === 'active'
      ).length,
    })),
  };
}

module.exports = { getOverview, getCourseAnalytics, getInstructorAnalytics };
