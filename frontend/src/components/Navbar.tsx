import type { User } from '../types';

export type View = 'dashboard' | 'catalogue' | 'course' | 'quiz';

interface NavbarProps {
  user: User | null;
  unreadCount: number;
  onNavigate: (view: View) => void;
  onSignOut: () => void;
}

export function Navbar({ user, unreadCount, onNavigate, onSignOut }: NavbarProps) {
  return (
    <header className="navbar">
      <button type="button" className="brand" onClick={() => onNavigate('dashboard')}>
        LearnHub LMS
      </button>
      <nav aria-label="Primary">
        <button type="button" onClick={() => onNavigate('dashboard')}>
          Dashboard
        </button>
        <button type="button" onClick={() => onNavigate('catalogue')}>
          Course catalogue
        </button>
      </nav>
      <div className="navbar-user">
        {user ? (
          <>
            <span>
              {user.name} ({user.role})
              {unreadCount > 0 ? ` · ${unreadCount} unread` : ''}
            </span>
            <button type="button" onClick={onSignOut}>
              Sign out
            </button>
          </>
        ) : (
          <span>Not signed in</span>
        )}
      </div>
    </header>
  );
}
