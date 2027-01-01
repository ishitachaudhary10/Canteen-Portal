export function ErrorBanner({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-800 transition hover:bg-red-100"
        >
          Retry
        </button>
      )}
    </div>
  );
}
