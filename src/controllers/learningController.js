'use strict';

const enrolmentService = require('../services/enrolmentService');
const progressService = require('../services/progressService');
const quizService = require('../services/quizService');
const assignmentService = require('../services/assignmentService');
const certificateService = require('../services/certificateService');
const notificationService = require('../services/notificationService');
const { requireAuth } = require('../utils/rbac');

module.exports = {
  enrol: ({ store, actor, params }) => ({
    status: 201,
    body: { enrolment: enrolmentService.enrol(store, requireAuth(actor), params.courseId) },
  }),
  withdraw: ({ store, actor, params }) => ({
    status: 200,
    body: { enrolment: enrolmentService.withdraw(store, requireAuth(actor), params.courseId) },
  }),
  myEnrolments: ({ store, actor }) => ({
    status: 200,
    body: { enrolments: enrolmentService.listEnrolmentsForStudent(store, requireAuth(actor).id) },
  }),
  completeLesson: ({ store, actor, params }) => ({
    status: 200,
    body: progressService.markLessonComplete(store, requireAuth(actor), params.lessonId),
  }),
  courseProgress: ({ store, actor, params }) => ({
    status: 200,
    body: progressService.getCourseProgress(store, requireAuth(actor).id, params.courseId),
  }),
  myProgress: ({ store, actor }) => ({
    status: 200,
    body: progressService.getStudentProgressSummary(store, requireAuth(actor).id),
  }),
  getQuiz: ({ store, params }) => ({
    status: 200,
    body: { quiz: quizService.getQuizForStudent(store, params.quizId) },
  }),
  createQuiz: ({ store, actor, params, body }) => ({
    status: 201,
    body: { quiz: quizService.createQuiz(store, requireAuth(actor), params.courseId, body) },
  }),
  submitQuiz: ({ store, actor, params, body }) => ({
    status: 201,
    body: { attempt: quizService.submitQuiz(store, requireAuth(actor), params.quizId, body.answers) },
  }),
  myQuizAttempts: ({ store, actor, query }) => ({
    status: 200,
    body: { attempts: quizService.listAttempts(store, requireAuth(actor).id, query.quizId) },
  }),
  createAssignment: ({ store, actor, params, body }) => ({
    status: 201,
    body: { assignment: assignmentService.createAssignment(store, requireAuth(actor), params.courseId, body) },
  }),
  submitAssignment: ({ store, actor, params, body }) => ({
    status: 201,
    body: { submission: assignmentService.submitAssignment(store, requireAuth(actor), params.assignmentId, body) },
  }),
  gradeSubmission: ({ store, actor, params, body }) => ({
    status: 200,
    body: { submission: assignmentService.gradeSubmission(store, requireAuth(actor), params.submissionId, body) },
  }),
  certificateEligibility: ({ store, actor, params }) => ({
    status: 200,
    body: certificateService.checkEligibility(store, requireAuth(actor).id, params.courseId),
  }),
  issueCertificate: ({ store, actor, params }) => ({
    status: 201,
    body: { certificate: certificateService.issueCertificate(store, requireAuth(actor), params.courseId) },
  }),
  myCertificates: ({ store, actor }) => ({
    status: 200,
    body: { certificates: certificateService.listCertificatesForStudent(store, requireAuth(actor).id) },
  }),
  verifyCertificate: ({ store, params }) => ({
    status: 200,
    body: certificateService.verifyCertificate(store, params.code),
  }),
  myNotifications: ({ store, actor, query }) => ({
    status: 200,
    body: {
      notifications: notificationService.listNotifications(store, requireAuth(actor).id, {
        unreadOnly: query.unreadOnly === 'true',
      }),
      unreadCount: notificationService.unreadCount(store, actor.id),
    },
  }),
  markNotificationRead: ({ store, actor, params }) => ({
    status: 200,
    body: { notification: notificationService.markAsRead(store, requireAuth(actor).id, params.notificationId) },
  }),
  markAllNotificationsRead: ({ store, actor }) => ({
    status: 200,
    body: { updated: notificationService.markAllAsRead(store, requireAuth(actor).id) },
  }),
};
