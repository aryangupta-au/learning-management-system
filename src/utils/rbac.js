'use strict';

const { ForbiddenError, UnauthorizedError } = require('./errors');

const ROLES = ['student', 'instructor', 'admin'];
const ROLE_RANK = { student: 1, instructor: 2, admin: 3 };

function hasRole(user, allowedRoles) {
  return Boolean(user && allowedRoles.includes(user.role));
}

function requireAuth(user) {
  if (!user) throw new UnauthorizedError();
  return user;
}

function requireRole(user, allowedRoles) {
  requireAuth(user);
  if (!hasRole(user, allowedRoles)) {
    throw new ForbiddenError(
      `This action requires one of the following roles: ${allowedRoles.join(', ')}.`
    );
  }
  return user;
}

function hasAtLeastRole(user, minimumRole) {
  return Boolean(user && ROLE_RANK[user.role] >= ROLE_RANK[minimumRole]);
}

function isOwnerOrAdmin(user, ownerId) {
  return Boolean(user && (user.id === ownerId || user.role === 'admin'));
}

function requireOwnerOrAdmin(user, ownerId, message) {
  requireAuth(user);
  if (!isOwnerOrAdmin(user, ownerId)) {
    throw new ForbiddenError(message || 'Only the owner or an administrator can do this.');
  }
  return user;
}

module.exports = {
  ROLES,
  ROLE_RANK,
  hasRole,
  requireAuth,
  requireRole,
  hasAtLeastRole,
  isOwnerOrAdmin,
  requireOwnerOrAdmin,
};
