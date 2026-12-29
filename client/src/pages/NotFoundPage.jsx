import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { homePathForRole } from '../components/RouteGuards.jsx';

export function NotFoundPage() {
  const { user } = useAuth();
  const target = user ? homePathForRole(user.role) : '/login';

  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <div className="rounded-2xl border border-line bg-surface p-8 shadow-xs">
        <p className="text-sm font-semibold text-brand-700">404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-muted">
          The page you are looking for does not exist or may have moved.
        </p>
        <Link
          to={target}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Back to {user ? 'home' : 'log in'}
        </Link>
      </div>
    </div>
  );
}
