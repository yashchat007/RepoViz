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
  width?: number;
  onResizePointerDown?: (e: React.PointerEvent) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  hidden?: boolean;
}

export function CollapsibleFileTree({
  entries,
  selectedPath,
  onSelect,
  onLayoutChange,
  width = 220,
  onResizePointerDown,
  mobileOpen,
  onMobileClose,
  hidden,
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
  }, [open, width, onLayoutChange]);

  if (hidden) return null;

  const treePanel = (
    <FileTree
      entries={entries}
      selectedPath={selectedPath}
      onSelect={(path) => {
        onSelect(path);
        onMobileClose?.();
      }}
    />
  );

  return (
    <>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[70]" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-[rgba(7,8,6,0.65)]"
            aria-label="Close file tree"
            onClick={onMobileClose}
          />
          <div className="repoviz-frosted absolute left-0 top-0 bottom-0 w-[min(85vw,20rem)] rounded-r-2xl overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-panel)]">
              <span className="text-[14px] font-medium">Files</span>
              <button
                type="button"
                onClick={onMobileClose}
                className="text-[var(--text-muted)] px-2"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="h-[calc(100%-2.5rem)] overflow-hidden">{treePanel}</div>
          </div>
        </div>
      )}

      {!open ? (
        <div className="hidden lg:flex w-10 shrink-0 flex-col items-center pt-2">
          <button
            type="button"
            onClick={toggle}
            aria-label="Show file tree"
            title="Show file tree"
            className="repoviz-frosted h-9 w-9 rounded-xl border border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[rgba(255,255,255,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            ▸
          </button>
        </div>
      ) : (
        <div
          className="hidden lg:flex shrink-0 flex-col h-full min-h-0 max-h-full overflow-hidden relative transition-[width] duration-200 ease-out"
          style={{ width }}
        >
          <button
            type="button"
            onClick={toggle}
            aria-label="Hide file tree"
            title="Hide file tree"
            className="absolute right-2 top-3 z-10 h-7 w-7 rounded-lg border border-[var(--border-panel)] bg-[rgba(17,19,14,0.85)] text-[11px] text-[var(--text-muted)] hover:bg-[rgba(255,255,255,0.06)]"
          >
            ◂
          </button>
          {treePanel}
          {onResizePointerDown && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize file tree"
              onPointerDown={onResizePointerDown}
              className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-[rgba(192,240,70,0.2)]"
            />
          )}
        </div>
      )}
    </>
  );
}