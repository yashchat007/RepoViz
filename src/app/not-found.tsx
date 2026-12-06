import Link from "next/link";

import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="repoviz-frosted border-x-0 border-t-0 px-6 h-14 flex items-center">
        <Logo href="/" />
      </header>
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="repoviz-frosted max-w-md w-full rounded-2xl p-10 text-center space-y-4">
          <p className="font-mono text-[12px] text-[var(--text-muted)]">404</p>
          <h1 className="text-xl font-semibold">Page not found</h1>
          <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
            That route doesn’t exist. Head back to analyze a repository or open your
            workspace.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <Link href="/app/graph" className="repoviz-lime-button text-[14px] px-4 py-2">
              Open workspace
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border-panel)] px-4 py-2 text-[14px] text-[var(--text-secondary)]"
            >
              Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}