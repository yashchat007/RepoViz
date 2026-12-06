"use client";

import Link from "next/link";

export default function GlobalAppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)]">
      <div className="repoviz-frosted max-w-md w-full rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-[17px] font-semibold text-[var(--text-primary)]">
          Something went wrong
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
          RepoViz hit an unexpected error. Try again, or return to the workspace.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
          <button
            type="button"
            onClick={reset}
            className="repoviz-lime-button px-4 py-2 text-[14px]"
          >
            Try again
          </button>
          <Link
            href="/app/graph"
            className="inline-flex items-center justify-center rounded-full border border-[var(--border-panel)] px-4 py-2 text-[14px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Open workspace
          </Link>
        </div>
      </div>
    </div>
  );
}