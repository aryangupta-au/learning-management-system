'use strict';

const crypto = require('node:crypto');
const { UnauthorizedError } = require('./errors');

/**
 * Password hashing with scrypt (Node.js standard library).
 * Stored format: scrypt:<salt-hex>:<derived-key-hex>
 * Plain-text passwords are never stored.
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function base64UrlEncode(value) {
  return Buffer.from(value).toString('base64url');
}

/**
 * Compact HMAC-SHA256 signed token (JWT-shaped, implemented with the
 * standard library so the demo API needs no external dependencies).
 * A production deployment would normally use a vetted JWT library.
 */
function createToken(payload, secret, expiresInSeconds = 60 * 60 * 8) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const body = { ...payload, iat: now, exp: now + expiresInSeconds };
  const unsigned = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(body))}`;
  const signature = crypto.createHmac('sha256', secret).update(unsigned).digest('base64url');
  return `${unsigned}.${signature}`;
}

function verifyToken(token, secret) {
  if (typeof token !== 'string') throw new UnauthorizedError('A valid token is required.');
  const parts = token.split('.');
  if (parts.length !== 3) throw new UnauthorizedError('Token format is invalid.');
  const [headerPart, bodyPart, signature] = parts;
  const unsigned = `${headerPart}.${bodyPart}`;
  const expected = crypto.createHmac('sha256', secret).update(unsigned).digest('base64url');
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    actualBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    throw new UnauthorizedError('Token signature is invalid.');
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.from(bodyPart, 'base64url').toString('utf8'));
  } catch {
    throw new UnauthorizedError('Token payload is invalid.');
  }
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new UnauthorizedError('Token has expired.');
  }
  return payload;
}

function generateCertificateCode(studentId, courseId) {
  const digest = crypto
    .createHash('sha256')
    .update(`${studentId}:${courseId}:${Date.now()}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
  return `LMS-${digest.slice(0, 4)}-${digest.slice(4, 8)}-${digest.slice(8, 12)}`;
}

module.exports = { hashPassword, verifyPassword, createToken, verifyToken, generateCertificateCode };
