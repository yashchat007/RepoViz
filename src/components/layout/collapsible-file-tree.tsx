"use client";

import { useCallback, useEffect, useState } from "react";

import { FileTree } from "./file-tree";
import type { FileTreeEntry } from "./file-tree";

const STORAGE_KEY = "repoviz-file-tree-open";

interface CollapsibleFileTreeProps {
  entries: FileTreeEntry[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
  onLayoutChange?: () => void;
}

export function CollapsibleFileTree({
  entries,
  selectedPath,
  onSelect,
  onLayoutChange,
}: CollapsibleFileTreeProps) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "false") setOpen(false);
    } catch {
      /* ignore */
    }
  }, []);

  const toggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    requestAnimationFrame(() => onLayoutChange?.());
  }, [onLayoutChange]);

  useEffect(() => {
    onLayoutChange?.();
  }, [open, onLayoutChange]);

  if (!open) {
    return (
      <div className="hidden lg:flex w-10 shrink-0 flex-col items-center pt-2">
        <button
          type="button"
          onClick={toggle}
          aria-label="Show file tree"
          title="Show file tree"
          className="repoviz-frosted h-8 w-8 rounded-full border border-[var(--border-panel)] text-[11px] text-[var(--text-secondary)] hover:bg-[rgba(255,255,255,0.06)]"
        >
          ▸
        </button>
      </div>
    );
  }

  return (
    <div className="hidden lg:flex w-[220px] shrink-0 flex-col min-h-0 relative">
      <button
        type="button"
        onClick={toggle}
        aria-label="Hide file tree"
        title="Hide file tree"
        className="absolute right-1 top-3 z-10 h-6 w-6 rounded-full border border-[var(--border-panel)] bg-[rgba(17,19,14,0.8)] text-[10px] text-[var(--text-muted)] hover:bg-[rgba(255,255,255,0.06)]"
      >
        ◂
      </button>
      <FileTree
        entries={entries}
        selectedPath={selectedPath}
        onSelect={onSelect}
      />
    </div>
  );
}