import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { homePathForRole } from './RouteGuards.jsx';

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  const linkClass = ({ isActive }) =>
    `inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition whitespace-nowrap ${
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-muted hover:bg-stone-100 hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
          <Link
            to={user ? homePathForRole(user.role) : '/login'}
            className="flex min-h-10 shrink-0 items-center gap-2 font-bold tracking-tight text-ink"
          >
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white"
              aria-hidden="true"
            >
              CP
            </span>
            <span className="text-base sm:text-lg">Canteen Portal</span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-2">
            {user?.role === 'consumer' && (
              <div className="hidden items-center gap-1 sm:flex">
                <NavLink to="/" end className={linkClass}>
                  Canteens
                </NavLink>
                <NavLink to="/cart" className={linkClass}>
                  Cart
                  {itemCount > 0 && (
                    <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                      {itemCount}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/orders" className={linkClass}>
                  Orders
                </NavLink>
              </div>
            )}

            {user?.role === 'vendor' && (
              <div className="hidden items-center gap-1 sm:flex">
                <NavLink to="/vendor/orders" className={linkClass}>
                  Orders
                </NavLink>
                <NavLink to="/vendor/menu" className={linkClass}>
                  Menu
                </NavLink>
                <NavLink to="/vendor/profile" className={linkClass}>
                  Shop
                </NavLink>
              </div>
            )}

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="ml-1 inline-flex min-h-10 items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:bg-stone-100 disabled:opacity-60"
              >
                {loggingOut ? 'Leaving...' : 'Log out'}
              </button>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    `inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-brand-700 text-white ring-2 ring-brand-600/30 ring-offset-1'
                        : 'bg-brand-600 text-white hover:bg-brand-700'
                    }`
                  }
                >
                  Register
                </NavLink>
              </>
            )}
          </nav>
        </div>

        {/* Dedicated mobile nav row so tap targets stay large with zero overflow at 360px. */}
        {user && (
          <nav
            aria-label="Mobile navigation"
            className="flex border-t border-line bg-surface px-2 py-1 sm:hidden"
          >
            {user.role === 'consumer' ? (
              <>
                <NavLink to="/" end className={(s) => `${linkClass(s)} flex-1 justify-center`}>
                  Canteens
                </NavLink>
                <NavLink to="/cart" className={(s) => `${linkClass(s)} flex-1 justify-center`}>
                  Cart
                  {itemCount > 0 && (
                    <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                      {itemCount}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/orders" className={(s) => `${linkClass(s)} flex-1 justify-center`}>
                  Orders
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/vendor/orders"
                  className={(s) => `${linkClass(s)} flex-1 justify-center`}
                >
                  Orders
                </NavLink>
                <NavLink
                  to="/vendor/menu"
                  className={(s) => `${linkClass(s)} flex-1 justify-center`}
                >
                  Menu
                </NavLink>
                <NavLink
                  to="/vendor/profile"
                  className={(s) => `${linkClass(s)} flex-1 justify-center`}
                >
                  Shop
                </NavLink>
              </>
            )}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-line bg-surface py-4 text-center text-xs text-muted">
        Campus Canteen Portal — Pay cash or UPI at pickup
      </footer>
    </div>
  );
}
