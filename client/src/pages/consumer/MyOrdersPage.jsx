import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../../api/client.js';
import { fetchMyOrders, updateOrderStatus } from '../../api/orderApi.js';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { LoadingState } from '../../components/LoadingState.jsx';
import { formatPaise } from '../../components/money.js';
import { ACTIVE_ORDER_STATUSES, OrderStatusBadge } from '../../components/StatusBadge.jsx';

const POLL_INTERVAL_MS = 10_000;

function formatOrderTime(isoString) {
  try {
    return new Date(isoString).toLocaleString([], {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [orderToCancel, setOrderToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
      setError('');
    }

    try {
      const list = await fetchMyOrders();
      setOrders(list);
      setError('');
    } catch (err) {
      if (!silent) {
        setError(getApiErrorMessage(err, 'Could not load your orders.'));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    // Poll every 10 seconds while on this page; clearInterval stops polling on leave.
    const timer = window.setInterval(() => {
      loadOrders({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [loadOrders]);

  const activeOrders = useMemo(
    () => orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status)),
    [orders]
  );
  const pastOrders = useMemo(
    () => orders.filter((o) => !ACTIVE_ORDER_STATUSES.includes(o.status)),
    [orders]
  );

  async function handleConfirmCancel() {
    if (!orderToCancel) return;
    setActionError('');
    setCancelling(true);
    try {
      const updated = await updateOrderStatus(orderToCancel.id, 'cancelled');
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setOrderToCancel(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not cancel this order.'));
      setOrderToCancel(null);
      loadOrders({ silent: true });
    } finally {
      setCancelling(false);
    }
  }

  function renderOrderCard(order) {
    return (
      <li
        key={order.id}
        className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-ink">
              {order.vendor?.shopName || 'Canteen vendor'}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              #{order.id.slice(-6).toUpperCase()} · {formatOrderTime(order.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <ul className="space-y-1 border-y border-line py-2.5 text-sm">
          {order.items.map((item) => (
            <li key={item.itemId} className="flex items-center justify-between gap-2">
              <span className="text-ink">
                <span className="font-semibold">{item.qty}×</span> {item.name}
              </span>
              <span className="shrink-0 text-muted">{formatPaise(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-ink">Total: {formatPaise(order.total)}</p>
            <p className="text-xs text-muted">Pay cash or UPI at pickup</p>
          </div>

          {order.status === 'placed' && (
            <button
              type="button"
              onClick={() => setOrderToCancel(order)}
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-800 transition hover:bg-red-100"
            >
              Cancel order
            </button>
          )}
        </div>
      </li>
    );
  }

  if (loading) {
    return <LoadingState label="Loading your orders..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">My orders</h1>
          <p className="mt-1 text-xs text-muted">
            {refreshing ? 'Refreshing...' : 'Updates automatically every 10 seconds'}
          </p>
        </div>
        <button
          type="button"
          disabled={refreshing}
          onClick={() => loadOrders({ silent: true })}
          className="inline-flex min-h-10 items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:bg-stone-100 disabled:opacity-60"
        >
          Refresh
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => loadOrders()} />}
      {actionError && <ErrorBanner message={actionError} />}

      {!error && orders.length === 0 && (
        <EmptyState
          title="No orders yet"
          description="When you place an order from a canteen menu, you can track it live here."
          action={
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Browse canteens
            </Link>
          }
        />
      )}

      {activeOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Active orders ({activeOrders.length})</h2>
          <ul className="space-y-3">{activeOrders.map(renderOrderCard)}</ul>
        </section>
      )}

      {pastOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Order history</h2>
          <ul className="space-y-3">{pastOrders.map(renderOrderCard)}</ul>
        </section>
      )}

      <ConfirmModal
        open={Boolean(orderToCancel)}
        title="Cancel this order?"
        message={
          orderToCancel
            ? `Cancel your order #${orderToCancel.id.slice(-6).toUpperCase()} from ${orderToCancel.vendor?.shopName || 'this shop'}? This only succeeds if the vendor has not accepted it yet.`
            : ''
        }
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        busy={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => {
          if (!cancelling) setOrderToCancel(null);
        }}
      />
    </div>
  );
}
