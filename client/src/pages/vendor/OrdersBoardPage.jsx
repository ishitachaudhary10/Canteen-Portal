import { Link } from 'react-router-dom';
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
        Incoming customer orders and status controls will appear here in Phase 4. In the meantime,
        you can manage your shop details and menu items.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          to="/vendor/menu"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Manage menu
        </Link>
        <Link
          to="/vendor/profile"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink transition hover:bg-stone-100"
        >
          Shop profile
        </Link>
      </div>
    </section>
  );
}
