"use client";

import { useEffect } from "react";

export type WorkspaceShortcutHandlers = {
  onFocusRepo: () => void;
  onEscape: () => void;
};

export function useWorkspaceShortcuts(handlers: WorkspaceShortcutHandlers) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const typing =
        tag === "input" ||
        tag === "textarea" ||
        (e.target as HTMLElement | null)?.isContentEditable;

      if (e.key === "Escape") {
        handlers.onEscape();
        return;
      }

      if (typing) return;

      if (e.key === "/" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handlers.onFocusRepo();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlers]);
}