import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function AppShell() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const linkClass = ({ isActive }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-canvas text-ink' : 'text-muted hover:text-ink'
    }`;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <NavLink to="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-accent font-display text-sm font-bold text-accent-fg">
                SP
              </span>
              <span className="font-display text-lg font-semibold tracking-tight">
                StagePass
              </span>
            </NavLink>

            <nav aria-label="Main navigation" className="flex items-center gap-1">
              <NavLink to="/" end className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={linkClass}>
                My Bookings
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              ) : null}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <span className="text-sm text-muted">
              {user?.name}
              {isAdmin ? (
                <span className="ml-2 rounded px-2 py-0.5 text-xs font-medium text-accent bg-[var(--theme-badge-bg)]">
                  Admin
                </span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink hover:bg-canvas"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
