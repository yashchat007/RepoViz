interface GraphErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function GraphErrorState({ message, onRetry }: GraphErrorStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 px-6 py-20 flex-1"
      role="alert"
    >
      <div className="repoviz-frosted rounded-panel p-8 max-w-md text-center">
        <h2 className="text-lg font-semibold text-foreground">Something went wrong</h2>
        <p className="text-sm text-text-muted mt-2">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 text-sm rounded-lg border border-[var(--panel-border)] px-3 py-1.5 hover:bg-white/40"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}