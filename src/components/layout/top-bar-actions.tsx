"use client";

import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";

export function TopBarActions() {
  const { isSignedIn } = useAuth();

  return (
    <>
      {isSignedIn ? (
        <UserButton appearance={{ elements: { avatarBox: "size-8" } }} />
      ) : (
        <SignInButton mode="redirect">
          <button
            type="button"
            className="repoviz-mono-chip h-8 px-3 text-[11px] text-[var(--text-secondary)] hover:border-[rgba(255,255,255,0.12)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="repoviz-status-dot" aria-hidden />
              sign in with github
            </span>
          </button>
        </SignInButton>
      )}
      <kbd className="hidden sm:inline-flex h-7 items-center rounded-full border border-[var(--border-panel)] bg-[rgba(17,19,14,0.5)] px-2 font-mono text-[10px] lowercase text-[var(--text-muted)]">
        ⌘k
      </kbd>
    </>
  );
}