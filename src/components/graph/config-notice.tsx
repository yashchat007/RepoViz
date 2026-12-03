interface ConfigNoticeProps {
  warnings: string[];
  geminiMode?: "live" | "mock";
  githubAuth?: "oauth" | "anonymous";
}

export function ConfigNotice({
  warnings,
  geminiMode,
  githubAuth,
}: ConfigNoticeProps) {
  if (warnings.length === 0 && geminiMode !== "mock") return null;

  return (
    <div className="mx-3 mt-2 repoviz-frosted rounded-panel px-3 py-2 text-[12px] text-[var(--text-secondary)] space-y-1">
      {githubAuth === "anonymous" && (
        <p>GitHub: unauthenticated (60 req/h). Sign in with GitHub for higher limits.</p>
      )}
      {geminiMode === "mock" && (
        <p className="font-medium text-[var(--text-primary)]">
          Summaries are mock — add GEMINI_API_KEY for live beginner-friendly text.
        </p>
      )}
      {warnings.slice(0, 3).map((w) => (
        <p key={w} className="text-[var(--text-muted)]">
          {w}
        </p>
      ))}
    </div>
  );
}