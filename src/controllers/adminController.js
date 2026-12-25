'use strict';

const analyticsService = require('../services/analyticsService');
const enrolmentService = require('../services/enrolmentService');
const { requireAuth, requireRole } = require('../utils/rbac');

module.exports = {
  overview: ({ store, actor }) => ({
    status: 200,
    body: analyticsService.getOverview(store, requireAuth(actor)),
  }),
  courseAnalytics: ({ store, actor, params }) => ({
    status: 200,
    body: analyticsService.getCourseAnalytics(store, requireAuth(actor), params.courseId),
  }),
  instructorAnalytics: ({ store, actor, params }) => ({
    status: 200,
    body: analyticsService.getInstructorAnalytics(store, requireAuth(actor), params.instructorId),
  }),
  courseStudents: ({ store, actor, params }) => {
    requireRole(requireAuth(actor), ['instructor', 'admin']);
    return { status: 200, body: { students: enrolmentService.listStudentsForCourse(store, params.courseId) } };
  },
};
