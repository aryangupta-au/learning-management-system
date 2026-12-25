'use strict';

const courseService = require('../services/courseService');
const discussionService = require('../services/discussionService');
const assignmentService = require('../services/assignmentService');
const { paginate } = require('../utils/pagination');
const { requireAuth } = require('../utils/rbac');

module.exports = {
  listCourses: ({ store, query }) => {
    const filters = { status: 'published', ...query };
    return { status: 200, body: paginate(courseService.listCourses(store, filters), query) };
  },
  getCourse: ({ store, params }) => ({
    status: 200,
    body: { course: courseService.getCourse(store, params.courseId) },
  }),
  getStructure: ({ store, params }) => ({
    status: 200,
    body: courseService.getCourseStructure(store, params.courseId),
  }),
  createCourse: ({ store, actor, body }) => ({
    status: 201,
    body: { course: courseService.createCourse(store, requireAuth(actor), body) },
  }),
  updateCourse: ({ store, actor, params, body }) => ({
    status: 200,
    body: { course: courseService.updateCourse(store, requireAuth(actor), params.courseId, body) },
  }),
  setStatus: ({ store, actor, params, body }) => ({
    status: 200,
    body: {
      course: courseService.setCourseStatus(store, requireAuth(actor), params.courseId, body.status),
    },
  }),
  addModule: ({ store, actor, params, body }) => ({
    status: 201,
    body: { module: courseService.addModule(store, requireAuth(actor), params.courseId, body) },
  }),
  addLesson: ({ store, actor, params, body }) => ({
    status: 201,
    body: {
      lesson: courseService.addLesson(store, requireAuth(actor), params.courseId, params.moduleId, body),
    },
  }),
  listDiscussion: ({ store, params }) => ({
    status: 200,
    body: { posts: discussionService.listPosts(store, params.courseId) },
  }),
  createDiscussionPost: ({ store, actor, params, body }) => ({
    status: 201,
    body: { post: discussionService.createPost(store, requireAuth(actor), params.courseId, body) },
  }),
  deleteDiscussionPost: ({ store, actor, params }) => ({
    status: 200,
    body: discussionService.deletePost(store, requireAuth(actor), params.postId),
  }),
  listAssignments: ({ store, params }) => ({
    status: 200,
    body: { assignments: assignmentService.listAssignmentsForCourse(store, params.courseId) },
  }),
};
