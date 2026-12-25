'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const authService = require('../src/services/authService');
const { hashPassword, verifyPassword, createToken, verifyToken } = require('../src/utils/security');
const { freshStore, SECRET } = require('./helpers');

test('passwords are hashed with scrypt and verified safely', () => {
  const hash = hashPassword('CorrectHorse123');
  assert.match(hash, /^scrypt:[0-9a-f]+:[0-9a-f]+$/);
  assert.equal(verifyPassword('CorrectHorse123', hash), true);
  assert.equal(verifyPassword('WrongHorse123', hash), false);
  assert.notEqual(hashPassword('CorrectHorse123'), hash, 'salts differ per hash');
});

test('registration creates a student and never exposes the password hash', () => {
  const store = freshStore();
  const user = authService.register(store, {
    name: 'Jamie Example',
    email: 'Jamie@Example.edu.au',
    password: 'StudyHard123',
  });
  assert.equal(user.role, 'student');
  assert.equal(user.email, 'jamie@example.edu.au');
  assert.equal(user.passwordHash, undefined);
});

test('registration rejects duplicate emails, weak passwords and admin self-signup', () => {
  const store = freshStore();
  assert.throws(
    () => authService.register(store, { name: 'Copy Cat', email: 'student@example.edu.au', password: 'StudyHard123' }),
    /already exists/
  );
  assert.throws(
    () => authService.register(store, { name: 'Weak Pass', email: 'weak@example.edu.au', password: 'short' }),
    /at least 10/
  );
  assert.throws(
    () => authService.register(store, { name: 'Sneaky Admin', email: 'sneaky@example.edu.au', password: 'StudyHard123', role: 'admin' }),
    /Administrator accounts/
  );
});

test('login issues a verifiable token and rejects bad credentials', () => {
  const store = freshStore();
  const { token, user } = authService.login(
    store,
    { email: 'student@example.edu.au', password: 'DemoLearn123' },
    SECRET
  );
  assert.equal(user.role, 'student');
  const payload = verifyToken(token, SECRET);
  assert.equal(payload.sub, 'user_student');
  assert.throws(
    () => authService.login(store, { email: 'student@example.edu.au', password: 'NopeNope123' }, SECRET),
    /incorrect/
  );
  assert.throws(() => verifyToken(token, 'another-secret'), /signature/);
});

test('expired and tampered tokens are rejected', () => {
  const expired = createToken({ sub: 'user_student' }, SECRET, -10);
  assert.throws(() => verifyToken(expired, SECRET), /expired/);
  assert.throws(() => verifyToken('not.a.token', SECRET), /signature|invalid/);
});

test('authenticate resolves the token owner and changePassword works', () => {
  const store = freshStore();
  const { token } = authService.login(store, { email: 'instructor@example.edu.au', password: 'DemoTeach123' }, SECRET);
  const actor = authService.authenticate(store, token, SECRET);
  assert.equal(actor.id, 'user_instructor');
  assert.deepEqual(authService.changePassword(store, actor.id, 'DemoTeach123', 'NewTeach456'), { changed: true });
  assert.throws(
    () => authService.login(store, { email: 'instructor@example.edu.au', password: 'DemoTeach123' }, SECRET),
    /incorrect/
  );
});
