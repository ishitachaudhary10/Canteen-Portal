import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { fetchVendorProfile } from '../api/vendorApi.js';
import { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorBanner } from './ErrorBanner.jsx';
import { LoadingState } from './LoadingState.jsx';

export function homePathForRole(role) {
  return role === 'vendor' ? '/vendor/orders' : '/';
}

export function RequireAuth({ allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState label="Checking your session..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-2xl border border-line bg-surface p-6 text-center shadow-xs">
          <h1 className="text-xl font-semibold text-ink">Access denied</h1>
          <p className="mt-2 text-sm text-muted">
            Your account ({user.role}) does not have permission to open this page.
          </p>
          <a
            href={homePathForRole(user.role)}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Go to your home
          </a>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

export function GuestOnly() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingState label="Loading..." />;
  }

  if (user) {
    return <Navigate to={homePathForRole(user.role)} replace />;
  }

  return <Outlet />;
}

// Redirect vendors without a shop profile to /vendor/profile before letting them
// open the Orders board or Menu manager. Uses local fetch instead of a third Context.
export function RequireVendorShop() {
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setError('');

    fetchVendorProfile()
      .then((vendor) => {
        if (!active) return;
        setStatus(vendor ? 'ready' : 'missing');
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Could not load your shop profile.'));
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  if (status === 'loading') {
    return <LoadingState label="Loading your shop..." />;
  }

  if (status === 'error') {
    return (
      <div className="mx-auto max-w-lg py-8">
        <ErrorBanner message={error} onRetry={() => setAttempt((n) => n + 1)} />
      </div>
    );
  }

  if (status === 'missing') {
    return <Navigate to="/vendor/profile" replace />;
  }

  return <Outlet />;
}
