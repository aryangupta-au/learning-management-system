'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const quizService = require('../src/services/quizService');
const assignmentService = require('../src/services/assignmentService');
const { freshStore, demoActors } = require('./helpers');

test('student quiz view hides correct answers', () => {
  const store = freshStore();
  const quiz = quizService.getQuizForStudent(store, 'quiz_cyber_1');
  assert.equal(quiz.questions.length, 3);
  assert.equal(quiz.questions[0].correctIndex, undefined);
  assert.equal(quiz.questions[0].explanation, undefined);
});

test('quiz grading scores answers, applies the pass mark and explains results', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  const attempt = quizService.submitQuiz(store, student, 'quiz_cyber_1', [1, 1, 0]);
  assert.equal(attempt.score, 2);
  assert.equal(attempt.maxScore, 3);
  assert.equal(attempt.percent, 67);
  assert.equal(attempt.passed, true);
  assert.equal(attempt.breakdown[2].isCorrect, false);
  assert.ok(attempt.breakdown[0].explanation.length > 0);
});

test('failing scores and the attempt limit are enforced', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  for (let index = 0; index < 3; index += 1) {
    const attempt = quizService.submitQuiz(store, student, 'quiz_cyber_1', [0, 0, 0]);
    assert.equal(attempt.passed, false);
  }
  assert.throws(() => quizService.submitQuiz(store, student, 'quiz_cyber_1', [1, 1, 2]), /Maximum of 3/);
  assert.equal(quizService.listAttempts(store, student.id, 'quiz_cyber_1').length, 3);
});

test('instructors create validated quizzes; bad questions are rejected', () => {
  const store = freshStore();
  const { instructor, student } = demoActors(store);
  const quiz = quizService.createQuiz(store, instructor, 'course_networking', {
    title: 'Networking check',
    passMarkPercent: 50,
    questions: [
      { prompt: 'What does DNS do?', options: ['Resolves names to addresses', 'Stores passwords'], correctIndex: 0, points: 2 },
    ],
  });
  assert.equal(quiz.questions[0].points, 2);
  assert.throws(
    () => quizService.createQuiz(store, instructor, 'course_networking', { title: 'Broken', questions: [{ prompt: 'Bad?', options: ['Only one'], correctIndex: 0 }] }),
    /at least two options/
  );
  assert.throws(
    () => quizService.createQuiz(store, student, 'course_networking', { title: 'Nope', questions: [{ prompt: 'Q?', options: ['A', 'B'], correctIndex: 0 }] }),
    /owner or an administrator/
  );
});

test('assignments accept submissions, flag late work and support resubmission', () => {
  const store = freshStore();
  const { student } = demoActors(store);
  const onTime = assignmentService.submitAssignment(store, student, 'assignment_cyber_1', {
    content: 'Three controls are MFA, patching and backups.',
  });
  assert.equal(onTime.isLate, false);
  assert.equal(onTime.status, 'submitted');
  const late = assignmentService.submitAssignment(store, student, 'assignment_cyber_1', {
    content: 'Updated reflection with more detail.',
    submittedAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  assert.equal(late.isLate, true);
  assert.equal(late.status, 'resubmitted');
  assert.equal(late.id, onTime.id);
});

test('instructors grade submissions within the score range', () => {
  const store = freshStore();
  const { instructor, student } = demoActors(store);
  const submission = assignmentService.submitAssignment(store, student, 'assignment_cyber_1', {
    content: 'Reflection text.',
  });
  assert.throws(() => assignmentService.gradeSubmission(store, instructor, submission.id, { score: 140 }), /between 0 and 100/);
  assert.throws(() => assignmentService.gradeSubmission(store, student, submission.id, { score: 50 }), /requires one of/);
  const graded = assignmentService.gradeSubmission(store, instructor, submission.id, {
    score: 85,
    feedback: 'Clear, practical examples.',
  });
  assert.equal(graded.status, 'graded');
  assert.equal(graded.score, 85);
  assert.equal(graded.gradedBy, instructor.id);
});
