'use strict';

const authService = require('../services/authService');
const { UnauthorizedError } = require('../utils/errors');

/** Returns the authenticated user, or null when no token was supplied. */
function resolveActor(store, headers, tokenSecret) {
  const header = headers.authorization || headers.Authorization;
  if (!header) return null;
  const [scheme, token] = String(header).split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new UnauthorizedError('Authorization header must use the Bearer scheme.');
  }
  return authService.authenticate(store, token, tokenSecret);
}

module.exports = { resolveActor };
