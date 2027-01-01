import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCanteens } from '../../api/canteenApi.js';
import { getApiErrorMessage } from '../../api/client.js';
import { fetchVendorProfile, saveVendorProfile } from '../../api/vendorApi.js';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { LoadingState } from '../../components/LoadingState.jsx';
import { ShopStatusBadge } from '../../components/StatusBadge.jsx';

export function ShopProfilePage() {
  const navigate = useNavigate();

  const [canteens, setCanteens] = useState([]);
  const [hasShop, setHasShop] = useState(false);
  const [shopName, setShopName] = useState('');
  const [canteenId, setCanteenId] = useState('');
  const [isOpen, setIsOpen] = useState(true);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [canteenList, vendor] = await Promise.all([fetchCanteens(), fetchVendorProfile()]);
      setCanteens(canteenList);

      if (vendor) {
        setHasShop(true);
        setShopName(vendor.shopName);
        setCanteenId(vendor.canteenId);
        setIsOpen(vendor.isOpen);
      } else {
        setHasShop(false);
        setCanteenId(canteenList[0]?.id || '');
        setIsOpen(true);
      }
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Could not load shop details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError('');
    setSuccessMsg('');
    setSaving(true);

    const wasNew = !hasShop;
    try {
      const saved = await saveVendorProfile({
        shopName: shopName.trim(),
        canteenId,
        isOpen,
      });
      setHasShop(true);
      setShopName(saved.shopName);
      setCanteenId(saved.canteenId);
      setIsOpen(saved.isOpen);

      if (wasNew) {
        navigate('/vendor/menu', { replace: true });
      } else {
        setSuccessMsg('Shop profile saved.');
      }
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Could not save your shop profile.'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading shop profile..." />;
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Shop profile</h1>
          <p className="mt-1 text-sm text-muted">
            {hasShop
              ? 'Update your shop name, campus canteen, and open/closed status.'
              : 'Set up your shop first so students can find your menu.'}
          </p>
        </div>
        {hasShop && <ShopStatusBadge isOpen={isOpen} />}
      </div>

      {loadError && <ErrorBanner message={loadError} onRetry={loadData} />}

      {!loadError && !hasShop && (
        <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
          One vendor account owns one shop. Complete this form to unlock your Menu manager and Orders board.
        </div>
      )}

      {!loadError && (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6">
          {saveError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {saveError}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="shop-name" className="mb-1.5 block text-sm font-medium text-ink">
                Shop name
              </label>
              <input
                id="shop-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Chai & Bites"
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink placeholder:text-stone-400 focus:border-brand-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="shop-canteen" className="mb-1.5 block text-sm font-medium text-ink">
                Canteen
              </label>
              <select
                id="shop-canteen"
                required
                value={canteenId}
                onChange={(e) => setCanteenId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink focus:border-brand-600 focus:outline-none"
              >
                {canteens.length === 0 && <option value="">No canteens available</option>}
                {canteens.map((canteen) => (
                  <option key={canteen.id} value={canteen.id}>
                    {canteen.name} — {canteen.location}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-cream/60 p-4">
              <div>
                <label htmlFor="shop-open" className="block text-sm font-semibold text-ink">
                  Accepting orders
                </label>
                <p className="mt-0.5 text-xs text-muted">
                  When closed, students can still browse your menu but cannot place orders.
                </p>
              </div>
              <button
                id="shop-open"
                type="button"
                role="switch"
                aria-checked={isOpen}
                onClick={() => setIsOpen((prev) => !prev)}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition ${
                  isOpen ? 'bg-emerald-600' : 'bg-stone-300'
                }`}
              >
                <span className="sr-only">Toggle shop open or closed</span>
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                    isOpen ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <button
              type="submit"
              disabled={saving || canteens.length === 0}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-600 px-5 text-base font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : hasShop ? 'Save shop profile' : 'Create shop & add menu'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
