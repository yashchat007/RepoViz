import type { AnalyzeApiError } from "@shared/pipeline";

import { humanizeAnalyzeError } from "@/lib/analyze-client-errors";

interface GraphErrorStateProps {
  error?: AnalyzeApiError;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function GraphErrorState({
  error,
  message,
  onRetry,
  retryLabel = "Try again",
}: GraphErrorStateProps) {
  const copy = error
    ? humanizeAnalyzeError(error)
    : {
        title: "Something went wrong",
        message: message ?? "An unknown error occurred.",
      };

  return (
    <div
      className="flex flex-col items-center justify-center gap-4 px-6 py-20 flex-1"
      role="alert"
    >
      <div className="repoviz-frosted rounded-panel p-8 max-w-lg text-center">
        <h2 className="text-lg font-semibold text-foreground">{copy.title}</h2>
        <p className="text-sm text-text-muted mt-2 whitespace-pre-wrap">{copy.message}</p>
        {copy.hint ? (
          <p className="text-xs text-[var(--text-muted)] mt-3">{copy.hint}</p>
        ) : null}
        {copy.detail ? (
          <p className="mt-4 text-left text-[11px] font-mono text-[var(--text-secondary)] bg-white/50 rounded-lg border border-[var(--border-panel)] p-3 break-all">
            {copy.detail}
          </p>
        ) : null}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 text-sm rounded-lg border border-[var(--panel-border)] px-3 py-1.5 hover:bg-white/40"
          >
            {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
}