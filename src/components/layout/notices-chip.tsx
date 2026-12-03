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
        className="repoviz-frosted h-7 shrink-0 rounded-full border border-[var(--border-panel)] px-2.5 text-[11px] text-[var(--text-secondary)] hover:bg-white/60"
      >
        ⚠ {notices.length} {notices.length === 1 ? "notice" : "notices"}
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Configuration notices"
          className="absolute right-0 top-[calc(100%+0.35rem)] z-50 w-[min(20rem,80vw)] repoviz-frosted rounded-panel border border-[var(--border-panel)] p-3 shadow-lg"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)] mb-2">
            Notices
          </p>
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