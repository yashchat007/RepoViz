import { AmbientRibbons } from "@/components/ui/ambient-ribbons";

interface GraphEmptyPromptProps {
  compact?: boolean;
}

export function GraphEmptyPrompt({ compact }: GraphEmptyPromptProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col items-center justify-center gap-4 px-6 py-16 text-center relative z-[3]">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <AmbientRibbons intense />
      </div>
      <p className="repoviz-mono-chip inline-flex items-center gap-1.5">
        <span className="repoviz-status-dot" aria-hidden />
        open beta · paste a repo to start
      </p>
      <div className="repoviz-frosted rounded-2xl max-w-lg p-10 border border-[var(--border-panel)]">
        <h2 className="text-2xl sm:text-[1.65rem] font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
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
        <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
          Type{" "}
          <span className="font-mono text-[var(--text-primary)]">owner/repo</span>{" "}
          in the bar above and hit{" "}
          <span className="text-[var(--accent)] font-medium">Analyze</span> for a
          left-to-right map of imports and API calls.
        </p>
        <p className="mt-5 font-mono text-[11px] lowercase text-[var(--text-muted)]">
          e.g. yashchat007/graphite
        </p>
      </div>
    </div>
  );
}