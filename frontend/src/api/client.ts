import type {
  Certificate,
  Course,
  CourseProgress,
  CourseStructure,
  Enrolment,
  LmsNotification,
  Paginated,
  Quiz,
  QuizAttempt,
  User,
} from '../types';

const TOKEN_KEY = 'lms-token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const error = (body.error ?? {}) as { code?: string; message?: string };
    throw new ApiError(response.status, error.code ?? 'UNKNOWN', error.message ?? 'Request failed.');
  }
  return body as T;
}

export const api = {
  async login(email: string, password: string): Promise<User> {
    const result = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(result.token);
    return result.user;
  },

  async register(name: string, email: string, password: string): Promise<User> {
    const result = await request<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    return result.user;
  },

  async me(): Promise<User> {
    const result = await request<{ user: User }>('/api/auth/me');
    return result.user;
  },

  listCourses(search = '', category = ''): Promise<Paginated<Course>> {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    const query = params.toString();
    return request<Paginated<Course>>(`/api/courses${query ? `?${query}` : ''}`);
  },

  getCourseStructure(courseId: string): Promise<CourseStructure> {
    return request<CourseStructure>(`/api/courses/${courseId}/structure`);
  },

  enrol(courseId: string): Promise<{ enrolment: Enrolment }> {
    return request(`/api/courses/${courseId}/enrol`, { method: 'POST' });
  },

  async myEnrolments(): Promise<Enrolment[]> {
    const result = await request<{ enrolments: Enrolment[] }>('/api/me/enrolments');
    return result.enrolments;
  },

  completeLesson(lessonId: string): Promise<{ summary: CourseProgress }> {
    return request(`/api/lessons/${lessonId}/complete`, { method: 'POST' });
  },

  courseProgress(courseId: string): Promise<CourseProgress> {
    return request<CourseProgress>(`/api/me/courses/${courseId}/progress`);
  },

  async getQuiz(quizId: string): Promise<Quiz> {
    const result = await request<{ quiz: Quiz }>(`/api/quizzes/${quizId}`);
    return result.quiz;
  },

  async submitQuiz(quizId: string, answers: (number | null)[]): Promise<QuizAttempt> {
    const result = await request<{ attempt: QuizAttempt }>(`/api/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
    return result.attempt;
  },

  async issueCertificate(courseId: string): Promise<Certificate> {
    const result = await request<{ certificate: Certificate }>(
      `/api/me/courses/${courseId}/certificate`,
      { method: 'POST' }
    );
    return result.certificate;
  },

  async myCertificates(): Promise<Certificate[]> {
    const result = await request<{ certificates: Certificate[] }>('/api/me/certificates');
    return result.certificates;
  },

  async myNotifications(): Promise<{ notifications: LmsNotification[]; unreadCount: number }> {
    return request('/api/me/notifications');
  },

  markAllNotificationsRead(): Promise<{ updated: number }> {
    return request('/api/me/notifications/read-all', { method: 'POST' });
  },
};
