import { Link } from 'react-router-dom';

/**
 * Shared split-column layout for Sign in and Create account screens.
 */
export default function AuthShell({ mode, title, subtitle, children }) {
  const isLogin = mode === 'login';

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/login" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-accent font-display text-sm font-bold text-white">
              SP
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              StagePass
            </span>
          </Link>
          <span className="text-sm text-muted">Box office access</span>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-14">
        <section className="lg:col-span-5 lg:pt-4">
          <h1 className="max-w-md text-3xl font-bold leading-tight sm:text-4xl">
            Live seats, locked in cleanly.
          </h1>
          <p className="mt-3 max-w-md text-base text-muted">
            Browse upcoming concerts, conferences, theatre, and sports, reserve
            exact seat counts, and manage bookings in one place.
          </p>

          <div className="mt-8 hidden max-w-sm overflow-hidden rounded-xl border border-line bg-surface p-5 lg:block">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-accent">Concert</p>
                <h2 className="mt-1 text-lg font-semibold text-ink">
                  Symphony Hall Live
                </h2>
                <p className="mt-0.5 text-sm text-muted">Grand Civic Arena</p>
              </div>
              <span className="rounded-md bg-canvas px-2.5 py-1 text-xs font-medium text-ink tabular-nums">
                42 seats left
              </span>
            </div>

            <div className="ticket-perforation mt-5 pt-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted">Standard admission</p>
                <p className="text-lg font-semibold text-ink tabular-nums">
                  $49.50
                </p>
              </div>
              <span className="rounded-md border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-muted">
                Instant confirmation
              </span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 lg:flex lg:justify-end">
          <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 sm:p-8">
            <nav
              aria-label="Account mode"
              className="mb-6 grid grid-cols-2 rounded-lg bg-canvas p-1"
            >
              <Link
                to="/login"
                className={`rounded-md py-2 text-center text-sm font-medium transition-colors ${
                  isLogin
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
                aria-current={isLogin ? 'page' : undefined}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className={`rounded-md py-2 text-center text-sm font-medium transition-colors ${
                  !isLogin
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
                aria-current={!isLogin ? 'page' : undefined}
              >
                Create account
              </Link>
            </nav>

            <h2 className="text-2xl font-semibold text-ink">{title}</h2>
            <p className="mt-1 mb-6 text-sm text-muted">{subtitle}</p>

            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
