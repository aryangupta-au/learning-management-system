'use strict';

/**
 * In-memory data store used by the runnable demo API and the test suite.
 *
 * The production data model is defined in db/schema.sql (PostgreSQL).
 * Services only depend on this plain-object shape, so swapping this store
 * for a PostgreSQL repository layer does not change service logic.
 */
function createStore() {
  return {
    users: [],
    courses: [],
    modules: [],
    lessons: [],
    enrolments: [],
    lessonProgress: [],
    quizzes: [],
    quizAttempts: [],
    assignments: [],
    assignmentSubmissions: [],
    certificates: [],
    discussionPosts: [],
    notifications: [],
    sequences: {},
  };
}

function nextId(store, prefix) {
  store.sequences[prefix] = (store.sequences[prefix] || 0) + 1;
  return `${prefix}_${store.sequences[prefix]}`;
}

function nowIso() {
  return new Date().toISOString();
}

module.exports = { createStore, nextId, nowIso };
