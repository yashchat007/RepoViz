"use client";

import { forwardRef } from "react";

interface RepoSelectorProps {
  value: string;
  onChange?: (ownerRepo: string) => void;
  onSubmit?: () => void;
  disabled?: boolean;
}

export const RepoSelector = forwardRef<HTMLInputElement, RepoSelectorProps>(
  function RepoSelector({ value, onChange, onSubmit, disabled }, ref) {
  return (
    <form
      className="repoviz-repo-field flex w-full min-w-[18rem] max-w-md items-center gap-2 rounded-full border border-[var(--border-panel)] bg-[rgba(20,22,15,0.65)] px-3 py-1.5 backdrop-blur-md"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <label className="sr-only" htmlFor="repo-selector">
        GitHub repository (owner/repo or URL)
      </label>
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        aria-hidden
        className="shrink-0 text-[var(--text-muted)]"
      >
        <path
          d="M1.5 3.5h4l1 1.5H12.5V11h-11V3.5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        />
      </svg>
      <input
        ref={ref}
        id="repo-selector"
        type="text"
        name="repo"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="flex-1 min-w-0 bg-transparent border-0 outline-none ring-0 font-mono text-[14px] tracking-normal text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:opacity-60 focus-visible:outline-none"
        placeholder="owner/repo or github.com/owner/repo"
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className="repoviz-lime-button shrink-0 text-[14px] px-4 py-1.5 disabled:opacity-50"
      >
        Analyze
      </button>
    </form>
  );
  },
);