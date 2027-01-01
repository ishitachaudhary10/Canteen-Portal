export function VegMarker({ isVeg }) {
  const colorClass = isVeg ? 'border-veg text-veg' : 'border-nonveg text-nonveg';
  const dotClass = isVeg ? 'bg-veg' : 'bg-nonveg';
  const label = isVeg ? 'Veg' : 'Non-veg';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${colorClass}`}>
      <span
        className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${colorClass}`}
        aria-hidden="true"
      >
        <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      </span>
      <span>{label}</span>
    </span>
  );
}
