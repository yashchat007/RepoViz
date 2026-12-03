import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";

import { Logo } from "@/components/ui/logo";

export default async function HomePage() {
  const { userId } = await auth();

  return (
    <div className="repoviz-canvas min-h-screen flex flex-col">
      <header className="repoviz-frosted border-x-0 border-t-0 px-6 h-14 flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3">
          {userId ? (
            <Link
              href="/app/graph"
              className="text-sm font-medium text-foreground hover:underline"
            >
              Workspace
            </Link>
          ) : (
            <SignInButton mode="redirect">
              <button type="button" className="repoviz-peach-button text-sm px-4 py-2">
                Sign in with GitHub
              </button>
            </SignInButton>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="repoviz-frosted rounded-panel max-w-lg w-full p-8 text-center space-y-5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            See any GitHub repo as an interactive map
          </h1>
          <p className="text-text-muted text-[15px] leading-relaxed">
            Per-file summaries on an alabaster canvas, verb-labeled edges, and a
            class-level layer beneath—beginner-friendly from day one.
          </p>
          {userId ? (
            <Link
              href="/app/graph"
              className="inline-flex repoviz-peach-button text-sm px-5 py-2.5 justify-center"
            >
              Open graph workspace
            </Link>
          ) : (
            <p className="text-sm text-text-muted">
              Sign in with GitHub via Clerk to use your own API quota (5,000
              req/hour).
            </p>
          )}
        </div>
      </main>
    </div>
  );
}