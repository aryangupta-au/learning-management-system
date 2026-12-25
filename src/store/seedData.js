'use strict';

/**
 * Synthetic demo data only. Every person, course and result below is
 * fictional and exists so the API can be explored immediately after
 * `npm start`. Demo passwords are hashed at start-up and must never be
 * reused anywhere real.
 */

const { createStore, nowIso } = require('./inMemoryStore');
const { hashPassword } = require('../utils/security');

function createSeedStore() {
  const store = createStore();
  const createdAt = nowIso();

  store.users.push(
    {
      id: 'user_admin',
      name: 'Demo Administrator (synthetic)',
      email: 'admin@example.edu.au',
      role: 'admin',
      passwordHash: hashPassword('DemoAdmin123'),
      isActive: true,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'user_instructor',
      name: 'Demo Instructor (synthetic)',
      email: 'instructor@example.edu.au',
      role: 'instructor',
      passwordHash: hashPassword('DemoTeach123'),
      isActive: true,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'user_student',
      name: 'Demo Student (synthetic)',
      email: 'student@example.edu.au',
      role: 'student',
      passwordHash: hashPassword('DemoLearn123'),
      isActive: true,
      createdAt,
      updatedAt: createdAt,
    }
  );

  store.courses.push(
    {
      id: 'course_cyber',
      title: 'Cybersecurity Foundations',
      slug: 'cybersecurity-foundations',
      description: 'Core security concepts for Australian workplaces: threats, controls, identity and incident basics.',
      category: 'Cybersecurity',
      level: 'beginner',
      status: 'published',
      instructorId: 'user_instructor',
      estimatedHours: 6,
      createdAt,
      updatedAt: createdAt,
      publishedAt: createdAt,
    },
    {
      id: 'course_networking',
      title: 'Networking Essentials',
      slug: 'networking-essentials',
      description: 'TCP/IP, DNS, routing and troubleshooting skills for entry-level network support roles.',
      category: 'Networking',
      level: 'beginner',
      status: 'published',
      instructorId: 'user_instructor',
      estimatedHours: 8,
      createdAt,
      updatedAt: createdAt,
      publishedAt: createdAt,
    },
    {
      id: 'course_draft',
      title: 'Cloud Operations (draft)',
      slug: 'cloud-operations-draft',
      description: 'Draft course used to demonstrate that unpublished courses reject enrolments.',
      category: 'Cloud',
      level: 'intermediate',
      status: 'draft',
      instructorId: 'user_instructor',
      estimatedHours: 5,
      createdAt,
      updatedAt: createdAt,
      publishedAt: null,
    }
  );

  store.modules.push(
    { id: 'module_cyber_1', courseId: 'course_cyber', title: 'Security mindset', position: 1, createdAt },
    { id: 'module_cyber_2', courseId: 'course_cyber', title: 'Identity and access', position: 2, createdAt },
    { id: 'module_net_1', courseId: 'course_networking', title: 'How networks communicate', position: 1, createdAt }
  );

  store.lessons.push(
    { id: 'lesson_cyber_1', courseId: 'course_cyber', moduleId: 'module_cyber_1', title: 'The CIA triad', content: 'Confidentiality, integrity and availability explained with workplace examples.', durationMinutes: 20, position: 1, isPreview: true, createdAt },
    { id: 'lesson_cyber_2', courseId: 'course_cyber', moduleId: 'module_cyber_1', title: 'Common threat types', content: 'Phishing, malware and social engineering, and how staff can spot them.', durationMinutes: 25, position: 2, isPreview: false, createdAt },
    { id: 'lesson_cyber_3', courseId: 'course_cyber', moduleId: 'module_cyber_2', title: 'Passwords and MFA', content: 'Strong passphrases, password managers and multi-factor authentication.', durationMinutes: 20, position: 1, isPreview: false, createdAt },
    { id: 'lesson_net_1', courseId: 'course_networking', moduleId: 'module_net_1', title: 'IP addressing basics', content: 'IPv4 addressing, subnets and gateways at an introductory level.', durationMinutes: 30, position: 1, isPreview: true, createdAt },
    { id: 'lesson_net_2', courseId: 'course_networking', moduleId: 'module_net_1', title: 'DNS in practice', content: 'How name resolution works and how to troubleshoot common DNS faults.', durationMinutes: 25, position: 2, isPreview: false, createdAt }
  );

  store.quizzes.push({
    id: 'quiz_cyber_1',
    courseId: 'course_cyber',
    title: 'Cybersecurity Foundations check',
    passMarkPercent: 60,
    maxAttempts: 3,
    createdAt,
    questions: [
      {
        id: 'question_1',
        prompt: 'Which option best describes multi-factor authentication?',
        options: ['Using two passwords', 'Combining something you know with something you have or are', 'Sharing one account', 'Turning off passwords'],
        correctIndex: 1,
        points: 1,
        explanation: 'MFA combines independent factors such as a password and an authenticator app.',
      },
      {
        id: 'question_2',
        prompt: 'A staff member receives an urgent email asking for gift cards. This is most likely…',
        options: ['A routine request', 'A phishing / social engineering attempt', 'A software update', 'A backup notification'],
        correctIndex: 1,
        points: 1,
        explanation: 'Urgency plus an unusual payment request is a classic social engineering pattern.',
      },
      {
        id: 'question_3',
        prompt: 'What does the “I” in the CIA triad stand for?',
        options: ['Internet', 'Identity', 'Integrity', 'Isolation'],
        correctIndex: 2,
        points: 1,
        explanation: 'Integrity means data has not been altered without authorisation.',
      },
    ],
  });

  store.assignments.push({
    id: 'assignment_cyber_1',
    courseId: 'course_cyber',
    title: 'Workplace security reflection',
    instructions: 'Write 300 words describing three controls that protect a small Australian business.',
    dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    maxScore: 100,
    createdAt,
  });

  store.enrolments.push({
    id: 'enrolment_seed_1',
    studentId: 'user_student',
    courseId: 'course_cyber',
    status: 'active',
    enrolledAt: createdAt,
    completedAt: null,
  });

  store.notifications.push({
    id: 'notification_seed_1',
    userId: 'user_student',
    type: 'welcome',
    title: 'Welcome to the demo LMS',
    message: 'This is synthetic demo data. Explore the Cybersecurity Foundations course to begin.',
    readAt: null,
    createdAt,
  });

  return store;
}

module.exports = { createSeedStore };
