import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchVendors } from '../../api/browseApi.js';
import { fetchCanteens } from '../../api/canteenApi.js';
import { getApiErrorMessage } from '../../api/client.js';
import { EmptyState } from '../../components/EmptyState.jsx';
import { ErrorBanner } from '../../components/ErrorBanner.jsx';
import { LoadingState } from '../../components/LoadingState.jsx';
import { ShopStatusBadge } from '../../components/StatusBadge.jsx';

export function HomePage() {
  const [canteens, setCanteens] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedCanteenId, setSelectedCanteenId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [canteenList, vendorList] = await Promise.all([fetchCanteens(), fetchVendors()]);
      setCanteens(canteenList);
      setVendors(vendorList);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load campus canteens.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const sections = useMemo(() => {
    const visibleCanteens =
      selectedCanteenId === 'all'
        ? canteens
        : canteens.filter((c) => c.id === selectedCanteenId);

    return visibleCanteens.map((canteen) => ({
      canteen,
      vendors: vendors.filter((v) => v.canteenId === canteen.id),
    }));
  }, [canteens, vendors, selectedCanteenId]);

  if (loading) {
    return <LoadingState label="Loading campus canteens..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Campus canteens</h1>
        <p className="mt-1 text-sm text-muted">
          Check which shops are open, browse menus, and skip the queue.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadDirectory} />}

      {!error && canteens.length > 0 && (
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label="Filter by canteen"
        >
          <button
            type="button"
            onClick={() => setSelectedCanteenId('all')}
            aria-pressed={selectedCanteenId === 'all'}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition ${
              selectedCanteenId === 'all'
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-line bg-surface text-ink hover:bg-stone-100'
            }`}
          >
            All canteens
          </button>
          {canteens.map((canteen) => {
            const active = selectedCanteenId === canteen.id;
            return (
              <button
                key={canteen.id}
                type="button"
                onClick={() => setSelectedCanteenId(canteen.id)}
                aria-pressed={active}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-line bg-surface text-ink hover:bg-stone-100'
                }`}
              >
                {canteen.name}
              </button>
            );
          })}
        </div>
      )}

      {!error && canteens.length === 0 && (
        <EmptyState
          title="No canteens available yet"
          description="Check back soon once campus canteens are added."
        />
      )}

      {!error &&
        sections.map(({ canteen, vendors: canteenVendors }) => (
          <section key={canteen.id} className="space-y-3">
            <div className="border-b border-line pb-2">
              <h2 className="text-lg font-bold text-ink">{canteen.name}</h2>
              <p className="text-xs text-muted">{canteen.location}</p>
            </div>

            {canteenVendors.length === 0 ? (
              <EmptyState
                title="No vendors here yet"
                description="Vendors in this canteen will appear once they set up their shop."
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {canteenVendors.map((vendor) => (
                  <li key={vendor.id}>
                    <Link
                      to={`/vendors/${vendor.id}`}
                      className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs transition hover:border-brand-600/50 hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-ink">
                            {vendor.shopName}
                          </h3>
                          <p className="mt-0.5 text-xs text-muted">{canteen.location}</p>
                        </div>
                        <ShopStatusBadge isOpen={vendor.isOpen} />
                      </div>

                      <span className="inline-flex items-center text-sm font-semibold text-brand-700">
                        View menu →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
    </div>
  );
}
