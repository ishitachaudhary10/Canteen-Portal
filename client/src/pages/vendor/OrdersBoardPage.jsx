import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../../api/client.js';
import { fetchVendorOrders, updateOrderStatus } from '../../api/orderApi.js';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { LoadingState } from '../../components/LoadingState.jsx';
import { formatPaise } from '../../components/money.js';
import { ACTIVE_ORDER_STATUSES, OrderStatusBadge } from '../../components/StatusBadge.jsx';

const POLL_INTERVAL_MS = 10_000;

// Mirrors server/src/config/orderStatus.js so the UI only ever renders valid vendor actions.
const VENDOR_ACTIONS_BY_STATUS = {
  placed: [
    { to: 'accepted', label: 'Accept', style: 'primary' },
    { to: 'rejected', label: 'Reject', style: 'danger', confirm: true },
  ],
  accepted: [{ to: 'preparing', label: 'Start preparing', style: 'primary' }],
  preparing: [{ to: 'ready', label: 'Mark ready', style: 'primary' }],
  ready: [{ to: 'completed', label: 'Mark completed', style: 'success' }],
};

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

export function OrdersBoardPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [orderToReject, setOrderToReject] = useState(null);

  const loadOrders = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
      setError('');
    }

    try {
      const list = await fetchVendorOrders();
      setOrders(list);
      setError('');
    } catch (err) {
      if (!silent) {
        setError(getApiErrorMessage(err, 'Could not load incoming orders.'));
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

  async function applyTransition(orderId, nextStatus) {
    setActionError('');
    setUpdatingId(orderId);
    try {
      const updated = await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setOrderToReject(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not update order status.'));
      setOrderToReject(null);
      loadOrders({ silent: true });
    } finally {
      setUpdatingId(null);
    }
  }

  function renderOrderCard(order) {
    const actions = VENDOR_ACTIONS_BY_STATUS[order.status] ?? [];
    const isBusy = updatingId === order.id;

    return (
      <li
        key={order.id}
        className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-xs"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-ink">
                {order.consumer?.name || 'Customer'}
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-sm font-bold text-ink">Total: {formatPaise(order.total)}</p>

          {actions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {actions.map((action) => {
                const btnClass =
                  action.style === 'danger'
                    ? 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                    : action.style === 'success'
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-brand-600 text-white hover:bg-brand-700';

                return (
                  <button
                    key={action.to}
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      action.confirm
                        ? setOrderToReject(order)
                        : applyTransition(order.id, action.to)
                    }
                    className={`inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold transition disabled:opacity-60 ${btnClass}`}
                  >
                    {isBusy ? 'Updating...' : action.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </li>
    );
  }

  if (loading) {
    return <LoadingState label="Loading orders board..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Orders board</h1>
          <p className="mt-1 text-xs text-muted">
            {refreshing ? 'Refreshing...' : 'Updates automatically every 10 seconds'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/vendor/menu"
            className="inline-flex min-h-10 items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:bg-stone-100"
          >
            Menu
          </Link>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => loadOrders({ silent: true })}
            className="inline-flex min-h-10 items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:bg-stone-100 disabled:opacity-60"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => loadOrders()} />}
      {actionError && <ErrorBanner message={actionError} />}

      {!error && orders.length === 0 && (
        <EmptyState
          title="No orders yet"
          description="New orders placed by students and staff will appear here automatically."
        />
      )}

      {activeOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Active orders ({activeOrders.length})</h2>
          <ul className="grid gap-3 sm:grid-cols-2">{activeOrders.map(renderOrderCard)}</ul>
        </section>
      )}

      {pastOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Order history</h2>
          <ul className="grid gap-3 sm:grid-cols-2">{pastOrders.map(renderOrderCard)}</ul>
        </section>
      )}

      <ConfirmModal
        open={Boolean(orderToReject)}
        title="Reject this order?"
        message={
          orderToReject
            ? `Reject order #${orderToReject.id.slice(-6).toUpperCase()} from ${orderToReject.consumer?.name || 'this customer'}?`
            : ''
        }
        confirmLabel="Reject order"
        cancelLabel="Keep order"
        busy={Boolean(orderToReject && updatingId === orderToReject.id)}
        onConfirm={() => {
          if (orderToReject) {
            applyTransition(orderToReject.id, 'rejected');
          }
        }}
        onCancel={() => {
          if (!updatingId) setOrderToReject(null);
        }}
      />
    </div>
  );
}
