import type { AnalyzeApiError } from "@shared/pipeline";

import { humanizeAnalyzeError } from "@/lib/analyze-client-errors";

interface GraphErrorStateProps {
  error?: AnalyzeApiError;
  message?: string;
  code?: string;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
}

export function GraphErrorState({
  error,
  message,
  code,
  onRetry,
  retryLabel = "Try again",
  onDismiss,
}: GraphErrorStateProps) {
  const copy = error
    ? humanizeAnalyzeError(error)
    : {
        title: "Something went wrong",
        code: code ?? "CLIENT",
        message: message ?? "An unknown error occurred.",
        detail: undefined as string | undefined,
      };

  return (
    <div
      className="flex flex-col items-center justify-center gap-4 px-6 py-20 flex-1"
      role="alert"
      aria-live="polite"
    >
      <div className="repoviz-frosted rounded-panel p-8 max-w-lg w-full text-center">
        <p className="text-[11px] font-mono uppercase tracking-wide text-[var(--text-muted)]">
          {copy.code}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-[var(--text-primary)]">{copy.title}</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-3 whitespace-pre-wrap text-left">
          {copy.message}
        </p>
        {copy.hint ? (
          <p className="text-xs text-[var(--text-muted)] mt-3 text-left">{copy.hint}</p>
        ) : null}
        {copy.detail ? (
          <pre className="mt-4 text-left text-[11px] font-mono text-[var(--text-secondary)] bg-white/50 rounded-lg border border-[var(--border-panel)] p-3 break-all whitespace-pre-wrap max-h-40 overflow-auto">
            {copy.detail}
          </pre>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="text-sm rounded-lg border border-[var(--panel-border)] px-3 py-1.5 hover:bg-white/40"
            >
              {retryLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="text-sm rounded-lg border border-[var(--panel-border)] px-3 py-1.5 hover:bg-white/40"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}