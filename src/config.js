'use strict';

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // Development-only fallback. Real deployments must set TOKEN_SECRET.
  tokenSecret: process.env.TOKEN_SECRET || 'development-only-change-me',
  databaseUrl: process.env.DATABASE_URL || '',
};
