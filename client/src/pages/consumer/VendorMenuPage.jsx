import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchVendorMenu } from '../../api/browseApi.js';
import { getApiErrorMessage } from '../../api/client.js';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { LoadingState } from '../../components/LoadingState.jsx';
import { formatPaise } from '../../components/money.js';
import { ShopStatusBadge } from '../../components/StatusBadge.jsx';
import { VegMarker } from '../../components/VegMarker.jsx';
import { useCart } from '../../context/CartContext.jsx';

export function VendorMenuPage() {
  const { id } = useParams();
  const {
    vendor: cartVendor,
    items: cartItems,
    itemCount,
    totalPaise,
    maxItemQty,
    addItem,
    replaceCartWithItem,
    updateQty,
  } = useCart();

  const [vendor, setVendor] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [vegOnly, setVegOnly] = useState(false);

  const [pendingSwitchItem, setPendingSwitchItem] = useState(null);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchVendorMenu(id);
      setVendor(data.vendor);
      setItems(data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load this vendor menu.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((it) => it.category)));
    return unique.sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [items, search, category, vegOnly]);

  const hasActiveFilters = search.trim() !== '' || category !== 'all' || vegOnly;

  function clearFilters() {
    setSearch('');
    setCategory('all');
    setVegOnly(false);
  }

  function getQtyInCart(itemId) {
    if (!cartVendor || cartVendor.id !== vendor?.id) return 0;
    return cartItems.find((it) => it.itemId === itemId)?.qty ?? 0;
  }

  function handleAdd(item) {
    const result = addItem(vendor, item);
    if (result.needsSwitch) {
      setPendingSwitchItem(item);
    }
  }

  function handleConfirmSwitch() {
    if (pendingSwitchItem && vendor) {
      replaceCartWithItem(vendor, pendingSwitchItem);
    }
    setPendingSwitchItem(null);
  }

  if (loading) {
    return <LoadingState label="Loading menu..." />;
  }

  if (error || !vendor) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex min-h-10 items-center text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to canteens
        </Link>
        <ErrorBanner message={error || 'Vendor not found.'} onRetry={loadMenu} />
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${itemCount > 0 ? 'pb-24' : ''}`}>
      <Link
        to="/"
        className="inline-flex min-h-10 items-center text-sm font-medium text-brand-700 hover:underline"
      >
        ← Back to canteens
      </Link>

      <header className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{vendor.shopName}</h1>
            {vendor.canteen && (
              <p className="mt-1 text-sm text-muted">
                {vendor.canteen.name} — {vendor.canteen.location}
              </p>
            )}
          </div>
          <ShopStatusBadge isOpen={vendor.isOpen} />
        </div>

        {!vendor.isOpen && (
          <p className="mt-4 rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2.5 text-sm text-stone-700">
            This shop is currently closed. You can browse the menu, and items can be ordered when it
            reopens.
          </p>
        )}
      </header>

      <section
        aria-label="Filter menu"
        className="rounded-2xl border border-line bg-surface p-4 shadow-xs"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div>
            <label htmlFor="menu-search" className="mb-1 block text-xs font-medium text-muted">
              Search dishes
            </label>
            <input
              id="menu-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by item name..."
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="menu-category" className="mb-1 block text-xs font-medium text-muted">
              Category
            </label>
            <select
              id="menu-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none sm:w-44"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            aria-pressed={vegOnly}
            onClick={() => setVegOnly((prev) => !prev)}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              vegOnly
                ? 'border-veg bg-emerald-50 text-emerald-900'
                : 'border-line bg-surface text-ink hover:bg-stone-100'
            }`}
          >
            <span
              className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-veg`}
              aria-hidden="true"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-veg" />
            </span>
            Veg only
          </button>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              Showing {filteredItems.length} of {items.length} item{items.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-brand-700 hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {items.length === 0 ? (
        <EmptyState
          title="No menu items yet"
          description="This shop has not added any dishes yet."
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="No matching dishes"
          description="Try clearing your search or changing the category/veg filter."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {filteredItems.map((item) => {
            const qty = getQtyInCart(item.id);
            const canAdd = vendor.isOpen && item.isAvailable;

            return (
              <li
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border bg-surface p-4 shadow-xs ${
                  item.isAvailable ? 'border-line' : 'border-stone-200 bg-stone-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <VegMarker isVeg={item.isVeg} />
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-muted">
                        {item.category}
                      </span>
                      {!item.isAvailable && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                          Sold out
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-ink">{item.name}</h2>
                    <p className="text-sm font-bold text-ink">{formatPaise(item.price)}</p>
                  </div>

                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-16 w-16 shrink-0 rounded-xl border border-line object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                </div>

                <div className="flex items-center justify-end border-t border-line pt-3">
                  {qty > 0 && canAdd ? (
                    <div className="inline-flex items-center gap-1 rounded-xl border border-brand-600/30 bg-brand-50 p-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, qty - 1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-base font-bold text-brand-700 shadow-xs transition hover:bg-brand-100"
                      >
                        −
                      </button>
                      <span
                        className="min-w-8 text-center text-sm font-bold text-ink"
                        aria-live="polite"
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, qty + 1)}
                        disabled={qty >= maxItemQty}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-base font-bold text-brand-700 shadow-xs transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAdd}
                      onClick={() => handleAdd(item)}
                      className="inline-flex min-h-10 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-600"
                    >
                      {!vendor.isOpen ? 'Shop closed' : !item.isAvailable ? 'Sold out' : 'Add to cart'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 px-4 py-3 shadow-lg backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">
                {itemCount} item{itemCount === 1 ? '' : 's'} · {formatPaise(totalPaise)}
              </p>
              {cartVendor && (
                <p className="truncate text-xs text-muted">From {cartVendor.shopName}</p>
              )}
            </div>
            <Link
              to="/cart"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              View cart →
            </Link>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingSwitchItem)}
        title="Start a new cart?"
        message={
          pendingSwitchItem && cartVendor
            ? `Your cart has items from "${cartVendor.shopName}". One order can only contain items from one shop. Clear your cart and add "${pendingSwitchItem.name}" from "${vendor.shopName}"?`
            : ''
        }
        confirmLabel="Clear cart & add"
        confirmVariant="primary"
        onConfirm={handleConfirmSwitch}
        onCancel={() => setPendingSwitchItem(null)}
      />
    </div>
  );
}
