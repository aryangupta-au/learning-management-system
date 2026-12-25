'use strict';

const http = require('node:http');
const config = require('./config');
const { createApp } = require('./app');

const app = createApp();

const server = http.createServer((request, response) => {
  const chunks = [];
  request.on('data', (chunk) => chunks.push(chunk));
  request.on('end', () => {
    let body = {};
    const raw = Buffer.concat(chunks).toString('utf8');
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        response.writeHead(400, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ error: { code: 'VALIDATION_ERROR', message: 'Request body must be valid JSON.' } }));
        return;
      }
    }
    const result = app.handleRequest({
      method: request.method,
      url: request.url,
      headers: request.headers,
      body,
    });
    response.writeHead(result.status, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    });
    response.end(JSON.stringify(result.body));
  });
});

if (require.main === module) {
  server.listen(config.port, () => {
    console.log(`Learning Management System API listening on http://localhost:${config.port}`);
    console.log('Synthetic demo accounts are documented in README.md (sample data only).');
  });
}

module.exports = { server };
