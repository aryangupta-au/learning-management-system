'use strict';

const { ConflictError, NotFoundError, ValidationError } = require('../utils/errors');
const {
  requireFields,
  validateString,
  validateEnum,
  validateSlug,
  slugify,
} = require('../utils/validation');
const { requireRole, requireOwnerOrAdmin } = require('../utils/rbac');
const { nextId, nowIso } = require('../store/inMemoryStore');

const LEVELS = ['beginner', 'intermediate', 'advanced', 'all-levels'];
const STATUSES = ['draft', 'published', 'archived'];

function getCourseRecord(store, courseId) {
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  return course;
}

function createCourse(store, actor, input) {
  requireRole(actor, ['instructor', 'admin']);
  requireFields(input, ['title', 'description', 'category']);
  const title = validateString(input.title, 'Title', { min: 3, max: 160 });
  const slug = input.slug ? validateSlug(input.slug) : slugify(title);
  if (store.courses.some((course) => course.slug === slug)) {
    throw new ConflictError('A course with this slug already exists.');
  }
  const course = {
    id: nextId(store, 'course'),
    title,
    slug,
    description: validateString(input.description, 'Description', { min: 10, max: 2000 }),
    category: validateString(input.category, 'Category', { min: 2, max: 80 }),
    level: input.level ? validateEnum(input.level, 'Level', LEVELS) : 'all-levels',
    status: 'draft',
    instructorId: actor.id,
    estimatedHours: Number(input.estimatedHours) || 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    publishedAt: null,
  };
  if (course.estimatedHours < 0) throw new ValidationError('Estimated hours cannot be negative.');
  store.courses.push(course);
  return course;
}

function listCourses(store, filters = {}) {
  const search = (filters.search || '').toLowerCase();
  return store.courses
    .filter((course) => !filters.status || course.status === filters.status)
    .filter((course) => !filters.category || course.category === filters.category)
    .filter((course) => !filters.level || course.level === filters.level)
    .filter((course) => !filters.instructorId || course.instructorId === filters.instructorId)
    .filter(
      (course) =>
        !search ||
        course.title.toLowerCase().includes(search) ||
        course.description.toLowerCase().includes(search)
    )
    .sort((a, b) => a.title.localeCompare(b.title));
}

function getCourse(store, courseId) {
  return getCourseRecord(store, courseId);
}

function updateCourse(store, actor, courseId, patch) {
  const course = getCourseRecord(store, courseId);
  requireOwnerOrAdmin(actor, course.instructorId);
  if (patch.title !== undefined) course.title = validateString(patch.title, 'Title', { min: 3, max: 160 });
  if (patch.description !== undefined) {
    course.description = validateString(patch.description, 'Description', { min: 10, max: 2000 });
  }
  if (patch.category !== undefined) course.category = validateString(patch.category, 'Category', { min: 2, max: 80 });
  if (patch.level !== undefined) course.level = validateEnum(patch.level, 'Level', LEVELS);
  if (patch.estimatedHours !== undefined) {
    const hours = Number(patch.estimatedHours);
    if (Number.isNaN(hours) || hours < 0) throw new ValidationError('Estimated hours cannot be negative.');
    course.estimatedHours = hours;
  }
  course.updatedAt = nowIso();
  return course;
}

function setCourseStatus(store, actor, courseId, status) {
  validateEnum(status, 'Status', STATUSES);
  const course = getCourseRecord(store, courseId);
  requireOwnerOrAdmin(actor, course.instructorId);
  if (status === 'published') {
    const lessonCount = store.lessons.filter((lesson) => lesson.courseId === courseId).length;
    if (lessonCount === 0) {
      throw new ValidationError('A course needs at least one lesson before it can be published.');
    }
    course.publishedAt = nowIso();
  }
  course.status = status;
  course.updatedAt = nowIso();
  return course;
}

function addModule(store, actor, courseId, input) {
  const course = getCourseRecord(store, courseId);
  requireOwnerOrAdmin(actor, course.instructorId);
  requireFields(input, ['title']);
  const existing = store.modules.filter((item) => item.courseId === courseId);
  const moduleRecord = {
    id: nextId(store, 'module'),
    courseId,
    title: validateString(input.title, 'Module title', { min: 2, max: 160 }),
    position: input.position ? Number(input.position) : existing.length + 1,
    createdAt: nowIso(),
  };
  store.modules.push(moduleRecord);
  return moduleRecord;
}

function addLesson(store, actor, courseId, moduleId, input) {
  const course = getCourseRecord(store, courseId);
  requireOwnerOrAdmin(actor, course.instructorId);
  const moduleRecord = store.modules.find((item) => item.id === moduleId && item.courseId === courseId);
  if (!moduleRecord) throw new NotFoundError('Module');
  requireFields(input, ['title']);
  const existing = store.lessons.filter((item) => item.moduleId === moduleId);
  const lesson = {
    id: nextId(store, 'lesson'),
    courseId,
    moduleId,
    title: validateString(input.title, 'Lesson title', { min: 2, max: 160 }),
    content: input.content ? validateString(input.content, 'Lesson content', { max: 20000 }) : '',
    durationMinutes: Math.max(0, Number(input.durationMinutes) || 0),
    position: input.position ? Number(input.position) : existing.length + 1,
    isPreview: Boolean(input.isPreview),
    createdAt: nowIso(),
  };
  store.lessons.push(lesson);
  return lesson;
}

function getCourseStructure(store, courseId) {
  const course = getCourseRecord(store, courseId);
  const modules = store.modules
    .filter((item) => item.courseId === courseId)
    .sort((a, b) => a.position - b.position)
    .map((moduleRecord) => ({
      ...moduleRecord,
      lessons: store.lessons
        .filter((lesson) => lesson.moduleId === moduleRecord.id)
        .sort((a, b) => a.position - b.position),
    }));
  const totalLessons = modules.reduce((sum, item) => sum + item.lessons.length, 0);
  const totalDurationMinutes = modules.reduce(
    (sum, item) => sum + item.lessons.reduce((inner, lesson) => inner + lesson.durationMinutes, 0),
    0
  );
  return { course, modules, totalLessons, totalDurationMinutes };
}

module.exports = {
  LEVELS,
  STATUSES,
  createCourse,
  listCourses,
  getCourse,
  updateCourse,
  setCourseStatus,
  addModule,
  addLesson,
  getCourseStructure,
};
