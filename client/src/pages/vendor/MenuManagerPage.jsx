import { useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage } from '../../api/client.js';
import {
  createVendorItem,
  deleteVendorItem,
  fetchVendorItems,
  updateVendorItem,
} from '../../api/vendorApi.js';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { LoadingState } from '../../components/LoadingState.jsx';
import { formatPaise, paiseToRupeesInput, rupeesInputToPaise } from '../../components/money.js';
import { VegMarker } from '../../components/VegMarker.jsx';

const CATEGORY_SUGGESTIONS = [
  'Meals',
  'Snacks',
  'South Indian',
  'Rolls',
  'Sandwiches',
  'Breakfast',
  'Beverages',
  'Healthy',
  'Desserts',
];

const INITIAL_FORM = {
  name: '',
  priceRupees: '',
  category: 'Snacks',
  isVeg: true,
  isAvailable: true,
  imageUrl: '',
};

export function MenuManagerPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const list = await fetchVendorItems();
      setItems(list);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Could not load your menu items.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  function openAddForm() {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setFormOpen(true);
  }

  function openEditForm(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      priceRupees: paiseToRupeesInput(item.price),
      category: item.category,
      isVeg: item.isVeg,
      isAvailable: item.isAvailable,
      imageUrl: item.imageUrl || '',
    });
    setFormError('');
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const price = rupeesInputToPaise(form.priceRupees);
    if (!price) {
      setFormError('Enter a valid price in ₹ (up to 2 decimal places, greater than 0).');
      return;
    }

    const payload = {
      name: form.name.trim(),
      price,
      category: form.category.trim(),
      isVeg: form.isVeg,
      isAvailable: form.isAvailable,
      imageUrl: form.imageUrl.trim(),
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateVendorItem(editingId, payload);
        setItems((prev) =>
          prev
            .map((it) => (it.id === updated.id ? updated : it))
            .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
        );
      } else {
        const created = await createVendorItem(payload);
        setItems((prev) =>
          [...prev, created].sort(
            (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
          )
        );
      }
      closeForm();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save menu item.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailable(item) {
    setActionError('');
    setTogglingId(item.id);
    try {
      const updated = await updateVendorItem(item.id, { isAvailable: !item.isAvailable });
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not update availability.'));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!itemToDelete) return;
    setActionError('');
    setDeleting(true);
    try {
      await deleteVendorItem(itemToDelete.id);
      setItems((prev) => prev.filter((it) => it.id !== itemToDelete.id));
      setItemToDelete(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not delete menu item.'));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading your menu..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Menu manager</h1>
          <p className="mt-1 text-sm text-muted">
            Add dishes, update prices, or mark items sold out instantly.
          </p>
        </div>

        {!formOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            + Add item
          </button>
        )}
      </div>

      {loadError && <ErrorBanner message={loadError} onRetry={loadItems} />}
      {actionError && <ErrorBanner message={actionError} />}

      {formOpen && (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">
              {editingId ? 'Edit menu item' : 'Add menu item'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-medium text-muted hover:bg-stone-100 hover:text-ink"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="item-name" className="mb-1.5 block text-sm font-medium text-ink">
                  Item name
                </label>
                <input
                  id="item-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Masala Dosa"
                  className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="item-price" className="mb-1.5 block text-sm font-medium text-ink">
                  Price (₹)
                </label>
                <input
                  id="item-price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={form.priceRupees}
                  onChange={(e) => setForm((f) => ({ ...f, priceRupees: e.target.value }))}
                  placeholder="e.g. 65 or 65.50"
                  className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="item-category"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Category
                </label>
                <input
                  id="item-category"
                  type="text"
                  list="category-suggestions"
                  required
                  minLength={2}
                  maxLength={40}
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  placeholder="e.g. Snacks"
                  className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
                />
                <datalist id="category-suggestions">
                  {CATEGORY_SUGGESTIONS.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <fieldset>
                <legend className="mb-1.5 block text-sm font-medium text-ink">Diet type</legend>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: true, label: 'Veg', active: 'border-veg bg-emerald-50 text-emerald-900' },
                    { value: false, label: 'Non-veg', active: 'border-nonveg bg-red-50 text-red-900' },
                  ].map((option) => {
                    const selected = form.isVeg === option.value;
                    return (
                      <label
                        key={option.label}
                        className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold transition ${
                          selected
                            ? option.active
                            : 'border-line bg-surface text-muted hover:bg-stone-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="isVeg"
                          checked={selected}
                          onChange={() => setForm((f) => ({ ...f, isVeg: option.value }))}
                          className="sr-only"
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            <div>
              <label htmlFor="item-image-url" className="mb-1.5 block text-sm font-medium text-ink">
                Image URL <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="item-image-url"
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                placeholder="https://example.com/photo.jpg"
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
              />
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                className="h-4 w-4 accent-brand-600"
              />
              Available for ordering right now
            </label>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add item'}
              </button>
            </div>
          </form>
        </section>
      )}

      {!loadError && items.length === 0 && !formOpen && (
        <EmptyState
          title="No menu items yet"
          description="Add your first dish so students can start browsing your menu."
          action={
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              + Add first item
            </button>
          }
        />
      )}

      {items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border bg-surface p-4 shadow-xs transition ${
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
                  <h3 className="truncate text-base font-semibold text-ink">{item.name}</h3>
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

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.isAvailable}
                    aria-label={`${item.name} available`}
                    disabled={togglingId === item.id}
                    onClick={() => handleToggleAvailable(item)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition disabled:opacity-60 ${
                      item.isAvailable ? 'bg-emerald-600' : 'bg-stone-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                        item.isAvailable ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="text-xs font-medium text-muted">
                    {item.isAvailable ? 'In stock' : 'Sold out'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="inline-flex min-h-9 items-center rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-stone-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="inline-flex min-h-9 items-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-800 transition hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={Boolean(itemToDelete)}
        title="Delete menu item?"
        message={
          itemToDelete
            ? `Remove "${itemToDelete.name}" from your menu? Past orders keep their own copy of the name and price.`
            : ''
        }
        confirmLabel="Delete item"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setItemToDelete(null);
        }}
      />
    </div>
  );
}
