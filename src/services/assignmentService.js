'use strict';

const { ForbiddenError, NotFoundError } = require('../utils/errors');
const { requireFields, validateString, validateDate, validateScore } = require('../utils/validation');
const { requireOwnerOrAdmin, requireRole } = require('../utils/rbac');
const { nextId, nowIso } = require('../store/inMemoryStore');
const { isEnrolled } = require('./enrolmentService');
const { notify } = require('./notificationService');

function createAssignment(store, actor, courseId, input) {
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  requireOwnerOrAdmin(actor, course.instructorId);
  requireFields(input, ['title', 'instructions', 'dueAt']);
  const assignment = {
    id: nextId(store, 'assignment'),
    courseId,
    title: validateString(input.title, 'Assignment title', { min: 2, max: 160 }),
    instructions: validateString(input.instructions, 'Instructions', { min: 5, max: 5000 }),
    dueAt: validateDate(input.dueAt, 'Due date'),
    maxScore: Math.max(1, Number(input.maxScore) || 100),
    createdAt: nowIso(),
  };
  store.assignments.push(assignment);
  return assignment;
}

function getAssignmentRecord(store, assignmentId) {
  const assignment = store.assignments.find((item) => item.id === assignmentId);
  if (!assignment) throw new NotFoundError('Assignment');
  return assignment;
}

function submitAssignment(store, actor, assignmentId, input) {
  const assignment = getAssignmentRecord(store, assignmentId);
  if (!isEnrolled(store, actor.id, assignment.courseId)) {
    throw new ForbiddenError('Enrol in this course before submitting assignments.');
  }
  requireFields(input, ['content']);
  const submittedAt = input.submittedAt ? validateDate(input.submittedAt, 'Submitted date') : nowIso();
  const existing = store.assignmentSubmissions.find(
    (item) => item.assignmentId === assignmentId && item.studentId === actor.id
  );
  if (existing) {
    existing.content = validateString(input.content, 'Submission content', { min: 1, max: 20000 });
    existing.submittedAt = submittedAt;
    existing.isLate = new Date(submittedAt) > new Date(assignment.dueAt);
    existing.status = 'resubmitted';
    existing.score = null;
    existing.feedback = null;
    existing.gradedAt = null;
    return existing;
  }
  const submission = {
    id: nextId(store, 'submission'),
    assignmentId,
    courseId: assignment.courseId,
    studentId: actor.id,
    content: validateString(input.content, 'Submission content', { min: 1, max: 20000 }),
    submittedAt,
    isLate: new Date(submittedAt) > new Date(assignment.dueAt),
    status: 'submitted',
    score: null,
    feedback: null,
    gradedAt: null,
    gradedBy: null,
  };
  store.assignmentSubmissions.push(submission);
  return submission;
}

function gradeSubmission(store, actor, submissionId, input) {
  requireRole(actor, ['instructor', 'admin']);
  const submission = store.assignmentSubmissions.find((item) => item.id === submissionId);
  if (!submission) throw new NotFoundError('Submission');
  const course = store.courses.find((item) => item.id === submission.courseId);
  if (course) requireOwnerOrAdmin(actor, course.instructorId);
  const assignment = getAssignmentRecord(store, submission.assignmentId);
  requireFields(input, ['score']);
  submission.score = validateScore(Number(input.score), assignment.maxScore);
  submission.feedback = input.feedback
    ? validateString(input.feedback, 'Feedback', { max: 2000 })
    : '';
  submission.status = 'graded';
  submission.gradedAt = nowIso();
  submission.gradedBy = actor.id;
  notify(
    store,
    submission.studentId,
    'assignment-graded',
    'Assignment graded',
    `Your submission for ${assignment.title} scored ${submission.score}/${assignment.maxScore}.`
  );
  return submission;
}

function listSubmissions(store, assignmentId) {
  return store.assignmentSubmissions.filter((item) => item.assignmentId === assignmentId);
}

function listAssignmentsForCourse(store, courseId) {
  return store.assignments
    .filter((item) => item.courseId === courseId)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

module.exports = {
  createAssignment,
  submitAssignment,
  gradeSubmission,
  listSubmissions,
  listAssignmentsForCourse,
};
