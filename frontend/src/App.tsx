import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api/client';
import type { Course, User } from './types';
import { Navbar, type View } from './components/Navbar';
import { Dashboard } from './pages/Dashboard';
import { CourseCatalog } from './pages/CourseCatalog';
import { CourseDetail } from './pages/CourseDetail';
import { QuizPage } from './pages/QuizPage';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>('dashboard');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [email, setEmail] = useState('student@example.edu.au');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then(setUser)
      .catch(() => setToken(null));
  }, []);

  useEffect(() => {
    if (!user) return;
    api
      .myNotifications()
      .then((result) => setUnreadCount(result.unreadCount))
      .catch(() => setUnreadCount(0));
  }, [user, view]);

  async function handleSignIn() {
    setError('');
    try {
      setUser(await api.login(email, password));
      setPassword('');
      setView('dashboard');
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : 'Sign-in failed.');
    }
  }

  function handleSignOut() {
    setToken(null);
    setUser(null);
    setSelectedCourse(null);
    setView('dashboard');
  }

  function openCourse(course: Course) {
    setSelectedCourse(course);
    setView('course');
  }

  return (
    <div className="app">
      <Navbar user={user} unreadCount={unreadCount} onNavigate={setView} onSignOut={handleSignOut} />
      {!user ? (
        <main className="page sign-in">
          <h1>Sign in to LearnHub LMS</h1>
          <p>
            Demo accounts use synthetic sample data. Try the demo student account documented in the
            project README.
          </p>
          <label>
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <p role="alert" className="error">{error}</p> : null}
          <button type="button" onClick={() => void handleSignIn()}>
            Sign in
          </button>
        </main>
      ) : view === 'catalogue' ? (
        <CourseCatalog onOpenCourse={openCourse} />
      ) : view === 'course' && selectedCourse ? (
        <CourseDetail courseId={selectedCourse.id} onBack={() => setView('catalogue')} />
      ) : view === 'quiz' ? (
        <QuizPage quizId="quiz_cyber_1" onBack={() => setView('dashboard')} />
      ) : (
        <Dashboard onOpenCourse={openCourse} />
      )}
      <footer className="footer">
        Learning Management System — portfolio project by Aryan Gupta. Sample data is synthetic.
      </footer>
    </div>
  );
}
