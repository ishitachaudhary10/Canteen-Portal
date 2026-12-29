export function LoadingState({ label = 'Loading...' }) {
  return (
    <div
      className="flex min-h-[200px] items-center justify-center p-6 text-sm text-muted"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-brand-600" />
        <span>{label}</span>
      </div>
    </div>
  );
}
