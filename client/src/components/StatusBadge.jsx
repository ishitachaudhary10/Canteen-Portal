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
