interface GraphEmptyPromptProps {
  compact?: boolean;
}

export function GraphEmptyPrompt({ compact }: GraphEmptyPromptProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="repoviz-frosted rounded-panel max-w-md p-8">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          Repository
        </p>
        <h2 className="mt-2 text-lg font-semibold text-[var(--text-primary)]">
          {compact ? "Enter a repo to analyze" : "Open a GitHub repository"}
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          Paste a full GitHub URL or type{" "}
          <span className="font-mono text-[var(--text-primary)]">owner/repo</span>{" "}
          in the field above, then click{" "}
          <span className="font-medium text-[var(--text-primary)]">Analyze</span>.
        </p>
        <p className="mt-4 text-xs text-[var(--text-muted)]">
          Example:{" "}
          <span className="font-mono">yashchat007/graphite</span>
        </p>
      </div>
    </div>
  );
}