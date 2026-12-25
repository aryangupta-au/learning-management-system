'use strict';

const { ConflictError, UnauthorizedError, NotFoundError } = require('../utils/errors');
const {
  requireFields,
  validateEmail,
  validatePassword,
  validateString,
  validateEnum,
} = require('../utils/validation');
const { hashPassword, verifyPassword, createToken, verifyToken } = require('../utils/security');
const { ROLES } = require('../utils/rbac');
const { nextId, nowIso } = require('../store/inMemoryStore');

function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

function findUserByEmail(store, email) {
  return store.users.find((user) => user.email === email);
}

function register(store, input) {
  requireFields(input, ['name', 'email', 'password']);
  const name = validateString(input.name, 'Name', { min: 2, max: 120 });
  const email = validateEmail(input.email);
  validatePassword(input.password);
  const role = input.role ? validateEnum(input.role, 'Role', ROLES) : 'student';

  // Public self-registration can never create an administrator account.
  if (role === 'admin') {
    throw new UnauthorizedError('Administrator accounts are created by an existing administrator.');
  }
  if (findUserByEmail(store, email)) {
    throw new ConflictError('An account with this email address already exists.');
  }

  const user = {
    id: nextId(store, 'user'),
    name,
    email,
    role,
    passwordHash: hashPassword(input.password),
    isActive: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  store.users.push(user);
  return publicUser(user);
}

function login(store, input, tokenSecret) {
  requireFields(input, ['email', 'password']);
  const email = validateEmail(input.email);
  const user = findUserByEmail(store, email);
  // Same error for unknown email and wrong password to avoid account probing.
  if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
    throw new UnauthorizedError('Email or password is incorrect.');
  }
  const token = createToken({ sub: user.id, role: user.role, email: user.email }, tokenSecret);
  return { token, user: publicUser(user) };
}

function authenticate(store, token, tokenSecret) {
  const payload = verifyToken(token, tokenSecret);
  const user = store.users.find((item) => item.id === payload.sub);
  if (!user || !user.isActive) throw new UnauthorizedError('Account is no longer active.');
  return publicUser(user);
}

function getUser(store, userId) {
  const user = store.users.find((item) => item.id === userId);
  if (!user) throw new NotFoundError('User');
  return publicUser(user);
}

function changePassword(store, userId, currentPassword, newPassword) {
  const user = store.users.find((item) => item.id === userId);
  if (!user) throw new NotFoundError('User');
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    throw new UnauthorizedError('Current password is incorrect.');
  }
  validatePassword(newPassword);
  user.passwordHash = hashPassword(newPassword);
  user.updatedAt = nowIso();
  return { changed: true };
}

module.exports = { register, login, authenticate, getUser, changePassword, publicUser };
