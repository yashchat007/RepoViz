"use client";

import { formatCoverageLine, type RepoAnalysisCoverage } from "@shared/coverage";

interface CoverageLineProps {
  coverage: Pick<RepoAnalysisCoverage, "mapped" | "summarized"> | null | undefined;
  loading?: boolean;
  className?: string;
}

export function CoverageLine({ coverage, loading, className = "" }: CoverageLineProps) {
  if (loading) {
    return (
      <span
        className={`font-mono text-[11px] lowercase text-[var(--text-muted)] ${className}`}
        aria-live="polite"
      >
        mapping source files…
      </span>
    );
  }
  if (!coverage || coverage.mapped === 0) return null;
  return (
    <span
      className={`font-mono text-[11px] lowercase text-[var(--text-secondary)] ${className}`}
      title="Indexed files in graph vs files with AI or tooling summaries"
    >
      {formatCoverageLine(coverage)}
    </span>
  );
}