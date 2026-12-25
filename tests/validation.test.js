'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const validation = require('../src/utils/validation');
const { paginate, parsePagination } = require('../src/utils/pagination');
const { hasRole, hasAtLeastRole, requireRole } = require('../src/utils/rbac');

test('email, slug and slugify validation behave predictably', () => {
  assert.equal(validation.validateEmail('  Person@Example.edu.au '), 'person@example.edu.au');
  assert.throws(() => validation.validateEmail('not-an-email'), /valid email/);
  assert.equal(validation.slugify('Networking: Essentials & Basics!'), 'networking-essentials-basics');
  assert.equal(validation.validateSlug('valid-slug-1'), 'valid-slug-1');
  assert.throws(() => validation.validateSlug('Invalid Slug'), /lower-case/);
});

test('string, enum, score and date validation reject bad input', () => {
  assert.equal(validation.validateString('  hello  ', 'Field'), 'hello');
  assert.throws(() => validation.validateString('', 'Field'), /between/);
  assert.equal(validation.validateEnum('student', 'Role', ['student', 'admin']), 'student');
  assert.throws(() => validation.validateEnum('superuser', 'Role', ['student']), /must be one of/);
  assert.equal(validation.validateScore(42, 100), 42);
  assert.throws(() => validation.validateScore(-1, 100), /between 0 and 100/);
  assert.match(validation.validateDate('2026-12-25', 'Due date'), /^2026-12-25/);
  assert.throws(() => validation.validateDate('not a date', 'Due date'), /valid date/);
});

test('pagination clamps page size and reports totals', () => {
  const items = Array.from({ length: 55 }, (_, index) => index + 1);
  const page = paginate(items, { page: '3', pageSize: '20' });
  assert.deepEqual(page.data, [41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55]);
  assert.equal(page.pagination.totalPages, 3);
  assert.deepEqual(parsePagination({ page: '-2', pageSize: '5000' }), { page: 1, pageSize: 100 });
});

test('RBAC helpers distinguish student, instructor and admin', () => {
  const student = { id: 'u1', role: 'student' };
  const instructor = { id: 'u2', role: 'instructor' };
  const admin = { id: 'u3', role: 'admin' };
  assert.equal(hasRole(student, ['student']), true);
  assert.equal(hasRole(student, ['admin']), false);
  assert.equal(hasAtLeastRole(instructor, 'student'), true);
  assert.equal(hasAtLeastRole(student, 'instructor'), false);
  assert.equal(hasAtLeastRole(admin, 'instructor'), true);
  assert.throws(() => requireRole(student, ['admin']), /requires one of/);
  assert.throws(() => requireRole(null, ['admin']), /Authentication is required/);
});
