'use strict';

const config = require('./config');
const { createSeedStore } = require('./store/seedData');
const { resolveActor } = require('./middleware/authMiddleware');
const { toErrorResponse } = require('./middleware/errorHandler');
const { dispatch } = require('./routes/router');

/**
 * Transport-independent application handler. The HTTP server and the test
 * suite both call handleRequest, so routing/auth/error behaviour is
 * verified without opening a socket.
 */
function createApp(options = {}) {
  const store = options.store || createSeedStore();
  const appConfig = { ...config, ...(options.config || {}) };

  function handleRequest({ method, url, headers = {}, body = {} }) {
    try {
      const parsed = new URL(url, 'http://localhost');
      const query = Object.fromEntries(parsed.searchParams.entries());
      const actor = resolveActor(store, headers, appConfig.tokenSecret);
      return dispatch(method.toUpperCase(), parsed.pathname, {
        store,
        actor,
        query,
        body: body || {},
        config: appConfig,
      });
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  return { handleRequest, store, config: appConfig };
}

module.exports = { createApp };
