"use client";

import { useEffect } from "react";

export type WorkspaceShortcutHandlers = {
  onFocusRepo: () => void;
  onToggleHelp: () => void;
  onEscape: () => void;
  onToggleFocusMode: () => void;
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
      } else if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        handlers.onToggleHelp();
      } else if (e.key === "f" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handlers.onToggleFocusMode();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlers]);
}