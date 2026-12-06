"use client";

interface InspectorPanelProps {
  path: string | null;
  category?: string;
  summary?: string;
  bullets?: string[];
  connects?: { label: string; detail: string }[];
  usedBy?: { label: string; detail: string }[];
  codePreview?: string;
  loading?: boolean;
  onClose?: () => void;
  className?: string;
}

export function InspectorPanel({
  path,
  category,
  summary,
  bullets = [],
  connects = [],
  usedBy = [],
  codePreview,
  loading,
  onClose,
  className = "",
}: InspectorPanelProps) {
  if (!path) {
    return (
      <aside className="repoviz-frosted flex flex-col h-full m-2 mr-3 ml-0 rounded-2xl">
        <div className="flex-1 flex items-center justify-center p-6 text-[13px] text-[var(--text-muted)] text-center">
          Select a file node to inspect summaries and connections.
        </div>
      </aside>
    );
  }

  const filename = path.split("/").pop() ?? path;

  return (
    <aside
      className={`repoviz-frosted flex flex-col h-full overflow-hidden m-2 mr-3 ml-0 rounded-2xl ${className}`}
    >
      <div className="flex items-start justify-between gap-2 px-4 py-3 border-b border-[var(--border-panel)]">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="repoviz-status-dot" aria-hidden />
            <h2 className="font-medium text-[16px] text-[var(--text-primary)]">{filename}</h2>
            {loading && <span className="repoviz-mono-chip text-[9px]">running</span>}
            {category && (
              <span className="font-mono text-[9px] lowercase text-[var(--accent)] px-1.5">
                {category.toLowerCase()}
              </span>
            )}
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1 text-lg leading-none"
            aria-label="Close inspector"
          >
            ×
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-5 text-[14px]">
        {loading ? (
          <p className="font-mono text-[11px] lowercase text-[var(--text-muted)]">loading…</p>
        ) : (
          <>
            <section>
              <h3 className="repoviz-section-label mb-2">plain english summary</h3>
              <p className="leading-relaxed text-[var(--text-secondary)]">{summary}</p>
            </section>

            {bullets.length > 0 && (
              <section>
                <h3 className="repoviz-section-label mb-2">what it does</h3>
                <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
                  {bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </section>
            )}

            {connects.length > 0 && (
              <section>
                <h3 className="repoviz-section-label mb-2">imports / calls</h3>
                <ul className="space-y-2">
                  {connects.map((c) => (
                    <li key={c.label}>
                      <span className="font-mono text-[12px] text-[var(--text-primary)]">
                        {c.label}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {" "}
                        — {c.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {usedBy.length > 0 && (
              <section>
                <h3 className="repoviz-section-label mb-2">used by</h3>
                <ul className="space-y-2">
                  {usedBy.map((c) => (
                    <li key={c.label}>
                      <span className="font-mono text-[12px] text-[var(--text-primary)]">
                        {c.label}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {" "}
                        — {c.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {codePreview && (
              <section>
                <h3 className="repoviz-section-label mb-2">code preview</h3>
                <pre className="font-mono text-[11px] leading-relaxed rounded-xl border border-[var(--border-panel)] bg-[rgba(7,8,6,0.6)] p-3 overflow-x-auto text-[var(--text-secondary)]">
                  {codePreview}
                </pre>
              </section>
            )}
          </>
        )}
      </div>
    </aside>
  );
}