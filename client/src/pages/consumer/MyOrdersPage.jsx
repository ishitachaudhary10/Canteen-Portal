import { Link } from 'react-router-dom';

export function MyOrdersPage() {
  return (
    <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink">My orders</h1>
      <p className="mt-2 text-sm text-muted">
        Order placement, live status tracking, cancellation, and history arrive in Phase 4.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        Browse canteens
      </Link>
    </section>
  );
}
