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
          <button type="button" className="repoviz-peach-button text-sm px-3.5 py-2">
            Sign in with GitHub
          </button>
        </SignInButton>
      )}
      <kbd className="hidden sm:inline-flex h-7 items-center rounded-md border border-[var(--border-panel)] bg-white/50 px-2 font-mono text-[11px] text-[var(--text-muted)]">
        ⌘K
      </kbd>
    </>
  );
}