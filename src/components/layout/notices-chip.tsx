"use client";

import { useEffect, useId, useRef, useState } from "react";

interface NoticesChipProps {
  notices: string[];
}

export function NoticesChip({ notices }: NoticesChipProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (notices.length === 0) return null;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="repoviz-mono-chip h-7 inline-flex items-center gap-1.5 shrink-0 text-[11px] text-[var(--text-secondary)] hover:border-[rgba(255,255,255,0.12)]"
      >
        <span className="repoviz-status-dot" aria-hidden />
        {notices.length} {notices.length === 1 ? "notice" : "notices"}
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Configuration notices"
          className="absolute right-0 top-[calc(100%+0.35rem)] z-50 w-[min(20rem,80vw)] repoviz-frosted rounded-2xl border border-[var(--border-panel)] p-3"
        >
          <p className="repoviz-section-label mb-2">notices</p>
          <ul className="space-y-2 text-[12px] text-[var(--text-secondary)] max-h-56 overflow-y-auto">
            {notices.map((n) => (
              <li key={n} className="leading-snug">
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}