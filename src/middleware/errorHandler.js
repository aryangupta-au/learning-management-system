'use strict';

const { AppError } = require('../utils/errors');

function toErrorResponse(error) {
  if (error instanceof AppError) {
    return {
      status: error.statusCode,
      body: {
        error: {
          code: error.code,
          message: error.message,
          details: error.details || undefined,
        },
      },
    };
  }
  // Never leak internal error details to clients.
  return {
    status: 500,
    body: { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } },
  };
}

module.exports = { toErrorResponse };
