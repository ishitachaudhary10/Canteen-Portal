import { useAuth } from '../../context/AuthContext.jsx';

export function OrdersBoardPage() {
  const { user } = useAuth();

  return (
    <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-8">
      <p className="text-sm font-medium text-brand-700">Vendor Dashboard</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
        Welcome, {user?.name}
      </h1>
      <p className="mt-2 text-sm text-muted">
        You are signed in as a <span className="font-semibold text-ink">{user?.role}</span>.
        Shop profile and menu management arrive in Phase 2, and live orders in Phase 4.
      </p>
    </section>
  );
}
