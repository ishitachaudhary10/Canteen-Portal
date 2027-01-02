import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../../api/client.js';
import { placeOrder } from '../../api/orderApi.js';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { formatPaise } from '../../components/money.js';
import { ShopStatusBadge } from '../../components/StatusBadge.jsx';
import { VegMarker } from '../../components/VegMarker.jsx';
import { useCart } from '../../context/CartContext.jsx';

function generateRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CartPage() {
  const navigate = useNavigate();
  const {
    vendor,
    items,
    itemCount,
    totalPaise,
    maxItemQty,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');

  // Keep a stable requestId for the current cart contents so retrying after a
  // network drop or double click never creates a duplicate order on the server.
  const requestKeyRef = useRef({ signature: '', requestId: '' });

  function getRequestIdForCurrentCart() {
    const signature = JSON.stringify({
      vendorId: vendor?.id,
      items: items.map((it) => [it.itemId, it.qty]),
    });
    if (requestKeyRef.current.signature !== signature) {
      requestKeyRef.current = { signature, requestId: generateRequestId() };
    }
    return requestKeyRef.current.requestId;
  }

  async function handlePlaceOrder() {
    if (!vendor || items.length === 0 || submitting || !vendor.isOpen) return;

    setOrderError('');
    setSubmitting(true);
    try {
      const requestId = getRequestIdForCurrentCart();
      await placeOrder({
        vendorId: vendor.id,
        requestId,
        items: items.map((it) => ({ itemId: it.itemId, qty: it.qty })),
      });
      requestKeyRef.current = { signature: '', requestId: '' };
      clearCart();
      navigate('/orders', { replace: true });
    } catch (err) {
      setOrderError(getApiErrorMessage(err, 'Could not place your order. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0 || !vendor) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Your cart</h1>
        <EmptyState
          title="Your cart is empty"
          description="Browse campus canteens and add dishes from one shop to place an order."
          action={
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Browse canteens
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Your cart</h1>
          <p className="mt-1 text-sm text-muted">
            {itemCount} item{itemCount === 1 ? '' : 's'} from{' '}
            <Link
              to={`/vendors/${vendor.id}`}
              className="font-semibold text-brand-700 hover:underline"
            >
              {vendor.shopName}
            </Link>
          </p>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={() => setConfirmClearOpen(true)}
          className="inline-flex min-h-10 items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium text-muted transition hover:bg-stone-100 hover:text-ink disabled:opacity-60"
        >
          Clear cart
        </button>
      </div>

      {orderError && <ErrorBanner message={orderError} />}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 shadow-xs">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{vendor.shopName}</p>
          {vendor.canteenName && <p className="truncate text-xs text-muted">{vendor.canteenName}</p>}
        </div>
        <div className="flex items-center gap-3">
          <ShopStatusBadge isOpen={vendor.isOpen} />
          <Link
            to={`/vendors/${vendor.id}`}
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            Add more
          </Link>
        </div>
      </div>

      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        {items.map((item) => (
          <li
            key={item.itemId}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <VegMarker isVeg={item.isVeg} />
              <h2 className="text-base font-semibold text-ink">{item.name}</h2>
              <p className="text-xs text-muted">{formatPaise(item.price)} each</p>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-cream p-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => updateQty(item.itemId, item.qty - 1)}
                  aria-label={`Decrease quantity of ${item.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-base font-bold text-ink shadow-xs transition hover:bg-stone-100 disabled:opacity-50"
                >
                  −
                </button>
                <span className="min-w-8 text-center text-sm font-bold text-ink" aria-live="polite">
                  {item.qty}
                </span>
                <button
                  type="button"
                  disabled={submitting || item.qty >= maxItemQty}
                  onClick={() => updateQty(item.itemId, item.qty + 1)}
                  aria-label={`Increase quantity of ${item.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-base font-bold text-ink shadow-xs transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  +
                </button>
              </div>

              <div className="text-right">
                <p className="text-sm font-bold text-ink">{formatPaise(item.price * item.qty)}</p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => removeItem(item.itemId)}
                  className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <div className="flex items-center justify-between text-base font-bold text-ink">
          <span>Estimated total</span>
          <span>{formatPaise(totalPaise)}</span>
        </div>

        <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
          <strong>Pay at pickup:</strong> Cash or UPI directly at the counter. No online payment
          required.
        </div>

        <p className="text-xs text-muted">
          Final prices and order total are always verified and calculated by the server when you
          place the order.
        </p>

        {!vendor.isOpen && (
          <p className="rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2.5 text-sm text-stone-700">
            This shop is closed right now, so you cannot place this order yet.
          </p>
        )}

        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={submitting || !vendor.isOpen}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-600 px-5 text-base font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          {submitting ? 'Placing order...' : !vendor.isOpen ? 'Shop closed' : 'Place order'}
        </button>
      </section>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear your cart?"
        message={`Remove all ${itemCount} item${itemCount === 1 ? '' : 's'} from ${vendor.shopName}?`}
        confirmLabel="Clear cart"
        onConfirm={() => {
          clearCart();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
