import { auth, clerkClient } from "@clerk/nextjs/server";
import Link from "next/link";
import { SignInButton, UserButton } from "@clerk/nextjs";

export default async function HomePage() {
  const { userId } = await auth();
  let displayName: string | null = null;

  if (userId) {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    displayName =
      user.username ??
      user.firstName ??
      user.emailAddresses[0]?.emailAddress ??
      null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <span className="font-semibold tracking-tight">RepoViz</span>
        <div className="flex items-center gap-3">
          {userId ? (
            <>
              {displayName && (
                <span className="text-sm text-zinc-400 hidden sm:inline">
                  {displayName}
                </span>
              )}
              <UserButton />
            </>
          ) : (
            <SignInButton mode="redirect">
              <button
                type="button"
                className="rounded-md bg-white text-zinc-900 px-3 py-1.5 text-sm font-medium"
              >
                Sign in with GitHub
              </button>
            </SignInButton>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center max-w-2xl mx-auto gap-6">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
          See any GitHub repo as an interactive map
        </h1>
        <p className="text-zinc-400 text-lg">
          Per-file summaries, verb-labeled connections, and a class-level
          drill-down — built as a real product from day one.
        </p>
        {userId ? (
          <Link
            href="/app/graph"
            className="rounded-md bg-emerald-500 text-zinc-950 px-5 py-2.5 text-sm font-semibold hover:bg-emerald-400 transition-colors"
          >
            Open graph workspace
          </Link>
        ) : (
          <p className="text-sm text-zinc-500">
            Sign in with GitHub via Clerk to use your own API quota (5,000
            req/hour).
          </p>
        )}
      </main>
    </div>
  );
}