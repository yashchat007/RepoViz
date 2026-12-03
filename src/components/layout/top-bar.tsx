import { Logo } from "@/components/ui/logo";

import { TopBarActions } from "./top-bar-actions";

interface TopBarProps {
  variant?: "marketing" | "workspace";
}

export function TopBar({ variant = "workspace" }: TopBarProps) {
  return (
    <header className="repoviz-frosted rounded-none border-x-0 border-t-0 px-4 h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-4 shrink-0 z-10">
      <div className="justify-self-start">
        <Logo href={variant === "workspace" ? "/app/graph" : "/"} />
      </div>

      {variant === "workspace" ? (
        <button
          type="button"
          className="justify-self-center flex items-center gap-2 max-w-xs w-full rounded-full border border-[var(--border-panel)] bg-white/40 px-3 py-1.5 text-left shadow-sm"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="shrink-0 text-[var(--text-muted)]">
            <path
              d="M1.5 3.5h4l1 1.5H12.5V11h-11V3.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
            />
          </svg>
          <span className="font-mono text-[12px] text-[var(--text-secondary)] truncate">
            yashchat007/graphite
          </span>
          <span className="ml-auto text-[var(--text-muted)] text-xs">▾</span>
        </button>
      ) : (
        <div />
      )}

      <div className="justify-self-end flex items-center gap-2.5">
        <TopBarActions />
      </div>
    </header>
  );
}