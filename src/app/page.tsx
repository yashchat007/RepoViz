import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";

import { AmbientSwirl } from "@/components/ui/ambient-swirl";
import { Logo } from "@/components/ui/logo";

export default async function HomePage() {
  const { userId } = await auth();

  return (
    <div className="repoviz-canvas min-h-screen flex flex-col relative">
      <AmbientSwirl vivid />
      <div className="relative z-[2] flex flex-col min-h-screen">
        <header className="repoviz-frosted border-x-0 border-t-0 px-6 h-14 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            {userId ? (
              <Link
                href="/app/graph"
                className="repoviz-lime-button text-sm px-4 py-2"
              >
                Open workspace
              </Link>
            ) : (
              <SignInButton mode="redirect">
                <button type="button" className="repoviz-lime-button text-sm px-4 py-2">
                  Sign in with GitHub
                </button>
              </SignInButton>
            )}
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <h1 className="sr-only">RepoViz</h1>
          <div className="repoviz-frosted rounded-2xl max-w-2xl w-full p-12 sm:p-14 text-center space-y-6 border border-[var(--border-panel)] scale-100 sm:scale-[1.02] lg:scale-[1.08] origin-center">
            <p className="repoviz-mono-chip inline-flex items-center gap-1.5 mx-auto text-[12px]">
              <span className="repoviz-status-dot" aria-hidden />
              open beta · all systems normal
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
              See any repo{" "}
              <span className="font-serif-display text-[1.12em]">flow</span> in plain
              english
            </h2>
            <p className="text-[var(--text-secondary)] text-[17px] sm:text-lg leading-relaxed max-w-xl mx-auto">
              Per-file summaries, verb-labeled edges, and a class layer — beginner-friendly
              from day one.
            </p>
            {userId ? (
              <Link
                href="/app/graph"
                className="inline-flex repoviz-lime-button text-sm px-5 py-2.5 justify-center"
              >
                Open graph workspace
              </Link>
            ) : (
              <p className="font-mono text-sm lowercase text-[var(--text-muted)]">
                sign in with github for 5,000 req/hour
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}