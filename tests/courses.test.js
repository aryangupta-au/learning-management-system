'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const courseService = require('../src/services/courseService');
const { freshStore, demoActors } = require('./helpers');

test('instructors can create courses; students cannot', () => {
  const store = freshStore();
  const { instructor, student } = demoActors(store);
  const course = courseService.createCourse(store, instructor, {
    title: 'IT Support Fundamentals',
    description: 'Help desk skills, ticketing and customer communication for support roles.',
    category: 'IT Support',
    level: 'beginner',
    estimatedHours: 4,
  });
  assert.equal(course.status, 'draft');
  assert.equal(course.slug, 'it-support-fundamentals');
  assert.throws(
    () => courseService.createCourse(store, student, { title: 'Nope Course', description: 'Students cannot create courses here.', category: 'Test' }),
    /requires one of/
  );
});

test('duplicate slugs and invalid levels are rejected', () => {
  const store = freshStore();
  const { instructor } = demoActors(store);
  assert.throws(
    () => courseService.createCourse(store, instructor, { title: 'Cybersecurity Foundations', description: 'A duplicate slug should be rejected clearly.', category: 'Cybersecurity' }),
    /slug already exists/
  );
  assert.throws(
    () => courseService.createCourse(store, instructor, { title: 'Odd Level Course', description: 'An invalid level should be rejected clearly.', category: 'Test', level: 'expert-plus' }),
    /Level must be one of/
  );
});

test('a course cannot be published without lessons, then publishes cleanly', () => {
  const store = freshStore();
  const { instructor } = demoActors(store);
  const course = courseService.createCourse(store, instructor, {
    title: 'Service Desk Skills',
    description: 'Practical service desk workflows and communication skills.',
    category: 'IT Support',
  });
  assert.throws(() => courseService.setCourseStatus(store, instructor, course.id, 'published'), /at least one lesson/);
  const moduleRecord = courseService.addModule(store, instructor, course.id, { title: 'Getting started' });
  courseService.addLesson(store, instructor, course.id, moduleRecord.id, {
    title: 'Welcome and expectations',
    content: 'Course overview.',
    durationMinutes: 10,
  });
  const published = courseService.setCourseStatus(store, instructor, course.id, 'published');
  assert.equal(published.status, 'published');
  assert.ok(published.publishedAt);
});

test('course listing supports search and category filters', () => {
  const store = freshStore();
  const published = courseService.listCourses(store, { status: 'published' });
  assert.equal(published.length, 2);
  const networking = courseService.listCourses(store, { status: 'published', category: 'Networking' });
  assert.equal(networking.length, 1);
  assert.equal(networking[0].slug, 'networking-essentials');
  const searched = courseService.listCourses(store, { search: 'dns' });
  assert.equal(searched.length, 1);
});

test('course structure returns ordered modules, lessons and totals', () => {
  const store = freshStore();
  const structure = courseService.getCourseStructure(store, 'course_cyber');
  assert.equal(structure.modules.length, 2);
  assert.equal(structure.totalLessons, 3);
  assert.equal(structure.totalDurationMinutes, 65);
  assert.equal(structure.modules[0].lessons[0].title, 'The CIA triad');
});

test('only the owning instructor or an admin can update a course', () => {
  const store = freshStore();
  const { instructor, admin, student } = demoActors(store);
  assert.throws(() => courseService.updateCourse(store, student, 'course_cyber', { title: 'Hijacked Title' }), /owner or an administrator/);
  const updated = courseService.updateCourse(store, admin, 'course_cyber', { estimatedHours: 7 });
  assert.equal(updated.estimatedHours, 7);
  const renamed = courseService.updateCourse(store, instructor, 'course_cyber', { level: 'intermediate' });
  assert.equal(renamed.level, 'intermediate');
});
