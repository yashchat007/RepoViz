"use client";

import { useMemo, useState } from "react";

interface GraphFileSearchProps {
  paths: string[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
  disabled?: boolean;
}

export function GraphFileSearch({
  paths,
  selectedPath,
  onSelect,
  disabled,
}: GraphFileSearchProps) {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return paths.slice(0, 8);
    return paths.filter((p) => p.toLowerCase().includes(q)).slice(0, 12);
  }, [paths, query]);

  const pick = (path: string) => {
    onSelect(path);
    setQuery("");
    window.dispatchEvent(
      new CustomEvent("repoviz-focus-node", { detail: { path } }),
    );
  };

  return (
    <div className="absolute top-3 left-1/2 z-20 w-[min(100%,18rem)] -translate-x-1/2 pointer-events-auto">
      <label className="sr-only" htmlFor="graph-file-search">
        Search files in graph
      </label>
      <input
        id="graph-file-search"
        type="search"
        disabled={disabled}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search files…"
        className="repoviz-frosted w-full rounded-xl border border-[var(--border-panel)] px-3 py-2 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-50"
      />
      {query.trim() && matches.length > 0 && (
        <ul
          className="repoviz-frosted mt-1 max-h-48 overflow-y-auto rounded-xl border border-[var(--border-panel)] py-1 text-[13px]"
          role="listbox"
        >
          {matches.map((path) => (
            <li key={path}>
              <button
                type="button"
                role="option"
                aria-selected={path === selectedPath}
                className={`w-full text-left px-3 py-1.5 hover:bg-[rgba(192,240,70,0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                  path === selectedPath
                    ? "text-[var(--accent)]"
                    : "text-[var(--text-secondary)]"
                }`}
                onClick={() => pick(path)}
              >
                <span className="font-mono text-[12px]">{path}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}