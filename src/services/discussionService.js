'use strict';

const { ForbiddenError, NotFoundError } = require('../utils/errors');
const { requireFields, validateString } = require('../utils/validation');
const { requireAuth } = require('../utils/rbac');
const { nextId, nowIso } = require('../store/inMemoryStore');
const { isEnrolled } = require('./enrolmentService');

function canParticipate(store, actor, course) {
  return (
    actor.role === 'admin' ||
    course.instructorId === actor.id ||
    isEnrolled(store, actor.id, course.id)
  );
}

function createPost(store, actor, courseId, input) {
  requireAuth(actor);
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  if (!canParticipate(store, actor, course)) {
    throw new ForbiddenError('Enrol in this course to join its discussion forum.');
  }
  requireFields(input, ['title', 'body']);
  if (input.parentId) {
    const parent = store.discussionPosts.find(
      (item) => item.id === input.parentId && item.courseId === courseId
    );
    if (!parent) throw new NotFoundError('Parent post');
  }
  const post = {
    id: nextId(store, 'post'),
    courseId,
    authorId: actor.id,
    parentId: input.parentId || null,
    title: validateString(input.title, 'Post title', { min: 2, max: 200 }),
    body: validateString(input.body, 'Post body', { min: 1, max: 5000 }),
    isPinned: false,
    createdAt: nowIso(),
  };
  store.discussionPosts.push(post);
  return post;
}

function listPosts(store, courseId) {
  const posts = store.discussionPosts
    .filter((item) => item.courseId === courseId)
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || a.createdAt.localeCompare(b.createdAt));
  const topLevel = posts.filter((post) => !post.parentId);
  return topLevel.map((post) => ({
    ...post,
    replies: posts.filter((reply) => reply.parentId === post.id),
  }));
}

function deletePost(store, actor, postId) {
  requireAuth(actor);
  const index = store.discussionPosts.findIndex((item) => item.id === postId);
  if (index === -1) throw new NotFoundError('Post');
  const post = store.discussionPosts[index];
  const course = store.courses.find((item) => item.id === post.courseId);
  const canModerate =
    actor.role === 'admin' || post.authorId === actor.id || (course && course.instructorId === actor.id);
  if (!canModerate) throw new ForbiddenError('Only the author, instructor or an administrator can delete this post.');
  store.discussionPosts.splice(index, 1);
  return { deleted: true, id: postId };
}

module.exports = { createPost, listPosts, deletePost };
