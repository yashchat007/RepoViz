interface GraphEmptyPromptProps {
  compact?: boolean;
  onFocusRepo?: () => void;
}

export function GraphEmptyPrompt({ compact, onFocusRepo }: GraphEmptyPromptProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col items-center justify-center gap-4 px-6 py-16 text-center relative z-[3]">
      <p className="repoviz-mono-chip inline-flex items-center gap-1.5">
        <span className="repoviz-status-dot" aria-hidden />
        open beta · paste a repo to start
      </p>
      <div className="repoviz-frosted rounded-2xl max-w-lg p-10 border border-[var(--border-panel)]">
        <h2 className="text-[1.75rem] sm:text-[2rem] font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
          {compact ? (
            "Enter a repo to analyze"
          ) : (
            <>
              See how your repo actually{" "}
              <span className="font-serif-display text-[1.15em] font-normal text-[var(--text-primary)]">
                flows
              </span>
              .
            </>
          )}
        </h2>
        <p className="mt-3 text-[15px] text-[var(--text-secondary)] leading-relaxed">
          Type{" "}
          <span className="font-mono text-[var(--text-primary)]">owner/repo</span>{" "}
          in the bar above and hit{" "}
          <span className="text-[var(--accent)] font-medium">Analyze</span> for a
          left-to-right map of imports and API calls.
        </p>
        <p className="mt-5 font-mono text-[12px] lowercase text-[var(--text-muted)]">
          e.g. yashchat007/graphite · press <kbd className="px-1">/</kbd> to focus input
        </p>
        {onFocusRepo && (
          <button
            type="button"
            onClick={onFocusRepo}
            className="mt-4 repoviz-lime-button text-[14px] px-4 py-2"
          >
            Enter a repository
          </button>
        )}
      </div>
    </div>
  );
}