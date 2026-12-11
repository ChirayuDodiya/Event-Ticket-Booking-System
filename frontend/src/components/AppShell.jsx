import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandMark from './BrandMark';
import ThemeToggle from './ThemeToggle';

export default function AppShell() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--theme-badge-bg)] text-accent'
        : 'text-muted hover:bg-canvas hover:text-ink'
    }`;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-5 sm:gap-7">
            <NavLink to="/" aria-label="StagePass home">
              <BrandMark />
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

            <div className="hidden items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-1 sm:inline-flex">
              <span
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-fg"
                aria-hidden="true"
              >
                {initial}
              </span>
              <span className="text-xs font-medium text-ink">{user?.name}</span>
              {isAdmin ? (
                <span className="rounded bg-[var(--theme-badge-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-accent">
                  Admin
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-canvas sm:text-sm"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
