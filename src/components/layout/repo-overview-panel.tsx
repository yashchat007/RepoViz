"use client";

import { useState } from "react";

import type { RepoOverview } from "@shared/pipeline";

export function RepoOverviewPanel({
  overview,
  owner,
  repo,
  className = "",
}: {
  overview?: RepoOverview;
  owner?: string;
  repo?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  if (!overview?.summary) return null;

  return (
    <div
      className={`absolute left-3 bottom-3 z-[5] max-w-md w-[min(100%,20rem)] pointer-events-auto ${className}`}
    >
      <div className="repoviz-frosted rounded-2xl border border-[var(--border-panel)] overflow-hidden shadow-lg">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left border-b border-[var(--border-panel)] hover:bg-[rgba(255,255,255,0.03)]"
        >
          <span className="repoviz-section-label">
            repo overview{owner && repo ? ` · ${owner}/${repo}` : ""}
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">{open ? "▾" : "▸"}</span>
        </button>
        {open && (
          <div className="px-4 py-3 space-y-3 max-h-[min(28vh,14rem)] overflow-y-auto">
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {overview.summary}
            </p>
            {overview.bullets.length > 0 && (
              <ul className="space-y-1 font-mono text-[10px] lowercase text-[var(--text-muted)]">
                {overview.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
            )}
            {overview.fromCache && (
              <p className="font-mono text-[9px] text-[var(--accent)]">cached overview</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}