'use strict';

const { ValidationError } = require('./errors');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function requireFields(input, fields) {
  const missing = fields.filter(
    (field) => input[field] === undefined || input[field] === null || input[field] === ''
  );
  if (missing.length > 0) {
    throw new ValidationError(`Missing required field(s): ${missing.join(', ')}.`, missing);
  }
}

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    throw new ValidationError('A valid email address is required.');
  }
  return email.trim().toLowerCase();
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 10) {
    throw new ValidationError('Password must be at least 10 characters long.');
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    throw new ValidationError('Password must include upper-case, lower-case and numeric characters.');
  }
  return password;
}

function validateString(value, field, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    throw new ValidationError(`${field} must be between ${min} and ${max} characters.`);
  }
  return value.trim();
}

function validateEnum(value, field, allowed) {
  if (!allowed.includes(value)) {
    throw new ValidationError(`${field} must be one of: ${allowed.join(', ')}.`);
  }
  return value;
}

function validateSlug(slug) {
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) {
    throw new ValidationError('Slug must use lower-case letters, numbers and single hyphens.');
  }
  return slug;
}

function slugify(title) {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function validateScore(score, maxScore) {
  if (typeof score !== 'number' || Number.isNaN(score) || score < 0 || score > maxScore) {
    throw new ValidationError(`Score must be a number between 0 and ${maxScore}.`);
  }
  return score;
}

function validateDate(value, field) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`${field} must be a valid date.`);
  }
  return date.toISOString();
}

module.exports = {
  requireFields,
  validateEmail,
  validatePassword,
  validateString,
  validateEnum,
  validateSlug,
  slugify,
  validateScore,
  validateDate,
};
