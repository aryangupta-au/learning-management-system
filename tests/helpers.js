'use strict';

const { createSeedStore } = require('../src/store/seedData');
const authService = require('../src/services/authService');

const SECRET = 'test-only-secret';

function freshStore() {
  return createSeedStore();
}

function actorFor(store, email, password) {
  return authService.login(store, { email, password }, SECRET).user;
}

function demoActors(store) {
  return {
    admin: actorFor(store, 'admin@example.edu.au', 'DemoAdmin123'),
    instructor: actorFor(store, 'instructor@example.edu.au', 'DemoTeach123'),
    student: actorFor(store, 'student@example.edu.au', 'DemoLearn123'),
  };
}

module.exports = { SECRET, freshStore, actorFor, demoActors };
