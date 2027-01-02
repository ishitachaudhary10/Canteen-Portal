export function ShopStatusBadge({ isOpen }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isOpen
          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
          : 'bg-stone-100 text-stone-700 ring-1 ring-stone-200'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isOpen ? 'bg-emerald-600' : 'bg-stone-500'}`}
        aria-hidden="true"
      />
      {isOpen ? 'Open' : 'Closed'}
    </span>
  );
}

const ORDER_STATUS_STYLES = {
  placed: { label: 'Placed', className: 'bg-amber-50 text-amber-900 ring-amber-200' },
  accepted: { label: 'Accepted', className: 'bg-sky-50 text-sky-900 ring-sky-200' },
  preparing: { label: 'Preparing', className: 'bg-orange-50 text-orange-900 ring-orange-200' },
  ready: { label: 'Ready for pickup', className: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
  completed: { label: 'Completed', className: 'bg-stone-100 text-stone-700 ring-stone-200' },
  rejected: { label: 'Rejected', className: 'bg-red-50 text-red-800 ring-red-200' },
  cancelled: { label: 'Cancelled', className: 'bg-stone-100 text-stone-600 ring-stone-200' },
};

export const ACTIVE_ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'ready'];

export function OrderStatusBadge({ status }) {
  const style = ORDER_STATUS_STYLES[status] ?? {
    label: status,
    className: 'bg-stone-100 text-stone-700 ring-stone-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${style.className}`}
    >
      {style.label}
    </span>
  );
}
