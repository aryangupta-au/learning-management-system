'use strict';

const authController = require('../controllers/authController');
const courseController = require('../controllers/courseController');
const learningController = require('../controllers/learningController');
const adminController = require('../controllers/adminController');
const { NotFoundError } = require('../utils/errors');

const routes = [
  ['GET', '/health', () => ({ status: 200, body: { status: 'ok', service: 'learning-management-system' } })],

  ['POST', '/api/auth/register', authController.register],
  ['POST', '/api/auth/login', authController.login],
  ['GET', '/api/auth/me', authController.me],
  ['POST', '/api/auth/change-password', authController.changePassword],

  ['GET', '/api/courses', courseController.listCourses],
  ['POST', '/api/courses', courseController.createCourse],
  ['GET', '/api/courses/:courseId', courseController.getCourse],
  ['PATCH', '/api/courses/:courseId', courseController.updateCourse],
  ['POST', '/api/courses/:courseId/status', courseController.setStatus],
  ['GET', '/api/courses/:courseId/structure', courseController.getStructure],
  ['POST', '/api/courses/:courseId/modules', courseController.addModule],
  ['POST', '/api/courses/:courseId/modules/:moduleId/lessons', courseController.addLesson],
  ['GET', '/api/courses/:courseId/discussion', courseController.listDiscussion],
  ['POST', '/api/courses/:courseId/discussion', courseController.createDiscussionPost],
  ['DELETE', '/api/discussion/:postId', courseController.deleteDiscussionPost],
  ['GET', '/api/courses/:courseId/assignments', courseController.listAssignments],
  ['POST', '/api/courses/:courseId/assignments', learningController.createAssignment],
  ['POST', '/api/courses/:courseId/quizzes', learningController.createQuiz],

  ['POST', '/api/courses/:courseId/enrol', learningController.enrol],
  ['POST', '/api/courses/:courseId/withdraw', learningController.withdraw],
  ['GET', '/api/me/enrolments', learningController.myEnrolments],
  ['POST', '/api/lessons/:lessonId/complete', learningController.completeLesson],
  ['GET', '/api/me/courses/:courseId/progress', learningController.courseProgress],
  ['GET', '/api/me/progress', learningController.myProgress],

  ['GET', '/api/quizzes/:quizId', learningController.getQuiz],
  ['POST', '/api/quizzes/:quizId/submit', learningController.submitQuiz],
  ['GET', '/api/me/quiz-attempts', learningController.myQuizAttempts],

  ['POST', '/api/assignments/:assignmentId/submit', learningController.submitAssignment],
  ['POST', '/api/submissions/:submissionId/grade', learningController.gradeSubmission],

  ['GET', '/api/me/courses/:courseId/certificate-eligibility', learningController.certificateEligibility],
  ['POST', '/api/me/courses/:courseId/certificate', learningController.issueCertificate],
  ['GET', '/api/me/certificates', learningController.myCertificates],
  ['GET', '/api/certificates/verify/:code', learningController.verifyCertificate],

  ['GET', '/api/me/notifications', learningController.myNotifications],
  ['POST', '/api/me/notifications/:notificationId/read', learningController.markNotificationRead],
  ['POST', '/api/me/notifications/read-all', learningController.markAllNotificationsRead],

  ['GET', '/api/admin/analytics/overview', adminController.overview],
  ['GET', '/api/admin/analytics/courses/:courseId', adminController.courseAnalytics],
  ['GET', '/api/admin/analytics/instructors/:instructorId', adminController.instructorAnalytics],
  ['GET', '/api/courses/:courseId/students', adminController.courseStudents],
];

function matchRoute(method, pathname) {
  const pathSegments = pathname.split('/').filter(Boolean);
  for (const [routeMethod, pattern, handler] of routes) {
    if (routeMethod !== method) continue;
    const patternSegments = pattern.split('/').filter(Boolean);
    if (patternSegments.length !== pathSegments.length) continue;
    const params = {};
    let matched = true;
    for (let index = 0; index < patternSegments.length; index += 1) {
      const segment = patternSegments[index];
      if (segment.startsWith(':')) {
        params[segment.slice(1)] = decodeURIComponent(pathSegments[index]);
      } else if (segment !== pathSegments[index]) {
        matched = false;
        break;
      }
    }
    if (matched) return { handler, params };
  }
  return null;
}

function dispatch(method, pathname, context) {
  const match = matchRoute(method, pathname);
  if (!match) throw new NotFoundError('Route');
  return match.handler({ ...context, params: match.params });
}

module.exports = { routes, matchRoute, dispatch };
