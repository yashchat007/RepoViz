import { UserButton } from "@clerk/nextjs";

import { Logo } from "@/components/ui/logo";

interface TopBarProps {
  variant?: "marketing" | "workspace";
  children?: React.ReactNode;
}

export function TopBar({ variant = "workspace", children }: TopBarProps) {
  return (
    <header className="repoviz-frosted rounded-none border-x-0 border-t-0 px-4 h-14 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-6 min-w-0">
        <Logo href={variant === "workspace" ? "/app/graph" : "/"} />
        {variant === "workspace" && (
          <div className="hidden md:flex items-center gap-2 min-w-0 flex-1 max-w-md">
            <label className="sr-only" htmlFor="repo-url">
              GitHub repository URL
            </label>
            <input
              id="repo-url"
              type="url"
              readOnly
              placeholder="https://github.com/owner/repo"
              defaultValue="https://github.com/yashchat007/graphite"
              className="w-full text-xs font-mono rounded-lg border border-[var(--panel-border)] bg-white/40 px-3 py-2 text-foreground placeholder:text-text-muted"
            />
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {children}
        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-8",
            },
          }}
        />
      </div>
    </header>
  );
}