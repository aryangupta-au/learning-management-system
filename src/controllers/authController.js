'use strict';

const authService = require('../services/authService');
const { requireAuth } = require('../utils/rbac');

module.exports = {
  register: ({ store, body }) => ({ status: 201, body: { user: authService.register(store, body) } }),
  login: ({ store, body, config }) => ({
    status: 200,
    body: authService.login(store, body, config.tokenSecret),
  }),
  me: ({ actor }) => ({ status: 200, body: { user: requireAuth(actor) } }),
  changePassword: ({ store, actor, body }) => ({
    status: 200,
    body: authService.changePassword(
      store,
      requireAuth(actor).id,
      body.currentPassword,
      body.newPassword
    ),
  }),
};
