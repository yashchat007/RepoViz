interface InspectorPanelProps {
  title: string;
  path?: string;
  summary?: string;
  layer: "files" | "classes";
  verbs?: string[];
  loading?: boolean;
}

export function InspectorPanel({
  title,
  path,
  summary,
  layer,
  verbs = [],
  loading,
}: InspectorPanelProps) {
  return (
    <aside className="repoviz-frosted flex flex-col h-full overflow-hidden rounded-panel m-2 mr-3 ml-0">
      <div className="px-3 py-2.5 border-b border-[var(--panel-border)]">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
          Inspector
        </h2>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-sm">
        {loading ? (
          <p className="text-text-muted text-xs">Loading selection…</p>
        ) : (
          <>
            <div>
              <p className="text-[11px] text-text-muted uppercase tracking-wide mb-1">
                Layer
              </p>
              <p className="font-medium">{layer === "files" ? "Files" : "Classes"}</p>
            </div>
            <div>
              <p className="text-[11px] text-text-muted uppercase tracking-wide mb-1">
                {title}
              </p>
              {path && (
                <p className="font-mono text-[12px] break-all text-foreground/90">
                  {path}
                </p>
              )}
            </div>
            {summary && (
              <div>
                <p className="text-[11px] text-text-muted uppercase tracking-wide mb-1">
                  Summary
                </p>
                <p className="text-[13px] leading-relaxed text-foreground/85">
                  {summary}
                </p>
              </div>
            )}
            {verbs.length > 0 && (
              <div>
                <p className="text-[11px] text-text-muted uppercase tracking-wide mb-1">
                  Outgoing verbs
                </p>
                <ul className="flex flex-wrap gap-1.5">
                  {verbs.map((v) => (
                    <li
                      key={v}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-white/50 border border-[var(--panel-border)] text-text-muted"
                    >
                      {v}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}