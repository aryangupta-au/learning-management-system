'use strict';

const { ForbiddenError, NotFoundError, ValidationError } = require('../utils/errors');
const { requireFields, validateString } = require('../utils/validation');
const { requireOwnerOrAdmin } = require('../utils/rbac');
const { nextId, nowIso } = require('../store/inMemoryStore');
const { isEnrolled } = require('./enrolmentService');
const { notify } = require('./notificationService');

function validateQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new ValidationError('A quiz needs at least one question.');
  }
  return questions.map((question, index) => {
    requireFields(question, ['prompt', 'options', 'correctIndex']);
    if (!Array.isArray(question.options) || question.options.length < 2) {
      throw new ValidationError(`Question ${index + 1} needs at least two options.`);
    }
    if (
      !Number.isInteger(question.correctIndex) ||
      question.correctIndex < 0 ||
      question.correctIndex >= question.options.length
    ) {
      throw new ValidationError(`Question ${index + 1} has an invalid correct answer index.`);
    }
    return {
      id: question.id || `question_${index + 1}`,
      prompt: validateString(question.prompt, 'Question prompt', { min: 3, max: 500 }),
      options: question.options.map((option) => String(option)),
      correctIndex: question.correctIndex,
      points: Math.max(1, Number(question.points) || 1),
      explanation: question.explanation ? String(question.explanation) : '',
    };
  });
}

function createQuiz(store, actor, courseId, input) {
  const course = store.courses.find((item) => item.id === courseId);
  if (!course) throw new NotFoundError('Course');
  requireOwnerOrAdmin(actor, course.instructorId);
  requireFields(input, ['title', 'questions']);
  const quiz = {
    id: nextId(store, 'quiz'),
    courseId,
    title: validateString(input.title, 'Quiz title', { min: 2, max: 160 }),
    questions: validateQuestions(input.questions),
    passMarkPercent: Math.min(100, Math.max(0, Number(input.passMarkPercent ?? 60))),
    maxAttempts: Math.max(1, Number(input.maxAttempts) || 3),
    createdAt: nowIso(),
  };
  store.quizzes.push(quiz);
  return quiz;
}

function getQuizRecord(store, quizId) {
  const quiz = store.quizzes.find((item) => item.id === quizId);
  if (!quiz) throw new NotFoundError('Quiz');
  return quiz;
}

/** Student-facing view: correct answers and explanations are never exposed. */
function getQuizForStudent(store, quizId) {
  const quiz = getQuizRecord(store, quizId);
  return {
    id: quiz.id,
    courseId: quiz.courseId,
    title: quiz.title,
    passMarkPercent: quiz.passMarkPercent,
    maxAttempts: quiz.maxAttempts,
    questions: quiz.questions.map(({ correctIndex, explanation, ...question }) => question),
  };
}

function gradeAnswers(quiz, answers) {
  if (!Array.isArray(answers)) throw new ValidationError('Answers must be an array.');
  let score = 0;
  let maxScore = 0;
  const breakdown = quiz.questions.map((question, index) => {
    maxScore += question.points;
    const selectedIndex = answers[index];
    const isCorrect = selectedIndex === question.correctIndex;
    if (isCorrect) score += question.points;
    return {
      questionId: question.id,
      selectedIndex: selectedIndex ?? null,
      correctIndex: question.correctIndex,
      isCorrect,
      pointsAwarded: isCorrect ? question.points : 0,
      explanation: question.explanation,
    };
  });
  const percent = maxScore === 0 ? 0 : Math.round((score / maxScore) * 100);
  return { score, maxScore, percent, passed: percent >= quiz.passMarkPercent, breakdown };
}

function submitQuiz(store, actor, quizId, answers) {
  const quiz = getQuizRecord(store, quizId);
  if (!isEnrolled(store, actor.id, quiz.courseId)) {
    throw new ForbiddenError('Enrol in this course before attempting its quizzes.');
  }
  const previousAttempts = store.quizAttempts.filter(
    (item) => item.studentId === actor.id && item.quizId === quizId
  );
  if (previousAttempts.length >= quiz.maxAttempts) {
    throw new ValidationError(`Maximum of ${quiz.maxAttempts} attempt(s) reached for this quiz.`);
  }
  const result = gradeAnswers(quiz, answers);
  const attempt = {
    id: nextId(store, 'attempt'),
    studentId: actor.id,
    quizId,
    courseId: quiz.courseId,
    attemptNumber: previousAttempts.length + 1,
    ...result,
    submittedAt: nowIso(),
  };
  store.quizAttempts.push(attempt);
  notify(
    store,
    actor.id,
    'quiz-result',
    result.passed ? 'Quiz passed' : 'Quiz result available',
    `You scored ${result.percent}% on ${quiz.title}.`
  );
  return attempt;
}

function listAttempts(store, studentId, quizId) {
  return store.quizAttempts.filter(
    (item) => item.studentId === studentId && (!quizId || item.quizId === quizId)
  );
}

function hasPassedCourseQuiz(store, studentId, courseId) {
  const quizzes = store.quizzes.filter((quiz) => quiz.courseId === courseId);
  if (quizzes.length === 0) return true;
  return quizzes.every((quiz) =>
    store.quizAttempts.some(
      (attempt) => attempt.studentId === studentId && attempt.quizId === quiz.id && attempt.passed
    )
  );
}

module.exports = {
  createQuiz,
  getQuizForStudent,
  gradeAnswers,
  submitQuiz,
  listAttempts,
  hasPassedCourseQuiz,
};
