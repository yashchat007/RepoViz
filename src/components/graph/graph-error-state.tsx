interface GraphErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function GraphErrorState({ message, onRetry }: GraphErrorStateProps) {
  return (
    <div
      className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-6"
      role="alert"
    >
      <h2 className="text-lg font-semibold text-red-400">Something went wrong</h2>
      <p className="text-sm text-zinc-400 text-center max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-sm rounded-md border border-zinc-700 px-3 py-1.5 hover:bg-zinc-900"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}