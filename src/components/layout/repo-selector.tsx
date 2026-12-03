"use client";

interface RepoSelectorProps {
  value: string;
  onChange?: (ownerRepo: string) => void;
  onSubmit?: () => void;
}

export function RepoSelector({ value, onChange, onSubmit }: RepoSelectorProps) {
  return (
    <form
      className="justify-self-center flex items-center gap-2 max-w-sm w-full"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <label className="sr-only" htmlFor="repo-selector">
        Repository
      </label>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="shrink-0 text-[var(--text-muted)]">
        <path
          d="M1.5 3.5h4l1 1.5H12.5V11h-11V3.5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        />
      </svg>
      <input
        id="repo-selector"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="flex-1 font-mono text-[12px] rounded-full border border-[var(--border-panel)] bg-white/50 px-3 py-1.5 text-[var(--text-secondary)]"
        placeholder="owner/repo"
      />
      <button
        type="submit"
        className="text-[11px] rounded-full border border-[var(--border-panel)] px-2 py-1 hover:bg-white/60"
      >
        Analyze
      </button>
    </form>
  );
}