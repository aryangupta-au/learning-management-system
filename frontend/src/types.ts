export type Role = 'student' | 'instructor' | 'admin';
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced' | 'all-levels';
export type CourseStatus = 'draft' | 'published' | 'archived';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Course {
  id: string;
  instructorId: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: CourseLevel;
  status: CourseStatus;
  estimatedHours: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  content: string;
  durationMinutes: number;
  position: number;
  isPreview: boolean;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  position: number;
  lessons: Lesson[];
}

export interface CourseStructure {
  course: Course;
  modules: CourseModule[];
  totalLessons: number;
  totalDurationMinutes: number;
}

export interface Enrolment {
  id: string;
  studentId: string;
  courseId: string;
  status: 'active' | 'withdrawn' | 'completed';
  enrolledAt: string;
  completedAt: string | null;
  course: Course | null;
}

export interface CourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  percent: number;
  isComplete: boolean;
  nextLessonId: string | null;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  points: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  passMarkPercent: number;
  maxAttempts: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  submittedAt: string;
}

export interface Certificate {
  id: string;
  courseId: string;
  courseTitle: string;
  verificationCode: string;
  issuedAt: string;
}

export interface LmsNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}
