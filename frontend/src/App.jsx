export default function App() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-accent text-sm font-semibold text-white">
              SP
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              StagePass
            </span>
          </div>
          <span className="text-sm text-muted">Event Ticket Booking</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <section className="max-w-xl rounded-xl border border-line bg-surface p-6">
          <h1 className="text-2xl font-semibold">Frontend workspace ready</h1>
          <p className="mt-2 text-sm text-muted">
            React, Tailwind CSS, and the API client are configured and ready for the
            authentication, events dashboard, bookings, and admin screens.
          </p>
        </section>
      </main>
    </div>
  );
}
