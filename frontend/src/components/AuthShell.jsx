import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';
import CategoryBadge from './CategoryBadge';
import ThemeToggle from './ThemeToggle';

/**
 * Viewport-fitted split layout for Sign in and Create account screens.
 */
export default function AuthShell({ mode, title, subtitle, children }) {
  const isLogin = mode === 'login';

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 sm:px-6">
          <Link to="/login" aria-label="StagePass">
            <BrandMark compact />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-3 sm:px-6">
        <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-center">
          <section className="hidden lg:col-span-5 lg:block">
            <h1 className="max-w-md text-3xl font-bold leading-tight xl:text-4xl">
              Live seats, locked in cleanly.
            </h1>
            <p className="mt-2.5 max-w-md text-sm text-muted sm:text-base">
              Browse upcoming concerts, conferences, theatre, and sports, reserve
              exact seat counts, and manage passes in one place.
            </p>

            <div className="ticket-card mt-5 max-w-sm overflow-hidden rounded-xl border border-line bg-surface">
              <div className="h-1 w-full bg-accent" aria-hidden="true" />
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <CategoryBadge category="concert" />
                  <span className="rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-medium text-ink tabular-nums">
                    42 seats left
                  </span>
                </div>

                <div className="mt-3.5 flex items-start gap-3.5">
                  <div className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-line bg-canvas py-1.5 text-center">
                    <span className="text-[11px] font-medium text-accent">Dec</span>
                    <span className="font-display text-lg font-bold leading-tight text-ink tabular-nums">
                      14
                    </span>
                  </div>
                  <div>
                    <h2 className="text-base font-semibold leading-snug text-ink">
                      Symphony Hall Live
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">Grand Civic Arena</p>
                  </div>
                </div>

                <div className="ticket-perforation mt-4 flex items-center justify-between pt-3.5">
                  <div>
                    <p className="text-xs text-muted">Admission</p>
                    <p className="text-lg font-semibold text-ink tabular-nums">
                      ₹49.50
                    </p>
                  </div>
                  <span className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-fg">
                    Instant pass
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 lg:flex lg:justify-end">
            <div className="ticket-card mx-auto w-full max-w-md rounded-xl border border-line bg-surface p-4 sm:p-5 lg:mx-0">
              <nav
                aria-label="Account mode"
                className="mb-3 grid grid-cols-2 rounded-lg bg-canvas p-1"
              >
                <Link
                  to="/login"
                  className={`rounded-md py-1.5 text-center text-sm font-medium transition-colors ${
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
                  className={`rounded-md py-1.5 text-center text-sm font-medium transition-colors ${
                    !isLogin
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                  aria-current={!isLogin ? 'page' : undefined}
                >
                  Create account
                </Link>
              </nav>

              <h1 className="text-xl font-semibold text-ink lg:hidden">
                {title}
              </h1>
              <h2 className="hidden text-xl font-semibold text-ink lg:block">
                {title}
              </h2>
              <p className="mt-0.5 mb-3 text-sm text-muted">{subtitle}</p>

              {children}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
