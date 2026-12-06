"use client";

import { useCallback, useState } from "react";

interface BottomHudProps {
  zoom?: number;
}

export function BottomHud({ zoom: initialZoom = 100 }: BottomHudProps) {
  const [zoom, setZoom] = useState(initialZoom);

  const bump = useCallback((delta: number) => {
    setZoom((z) => Math.min(140, Math.max(50, z + delta)));
  }, []);

  return (
    <div
      role="toolbar"
      aria-label="Graph controls"
      className="pointer-events-auto repoviz-frosted absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[11px] text-[var(--text-secondary)] z-20 border border-[var(--border-panel)]"
    >
      <span className="font-mono tabular-nums w-10 text-center lowercase">{zoom}%</span>
      <button
        type="button"
        className="h-7 w-7 rounded-full border border-[var(--border-panel)] hover:bg-[rgba(255,255,255,0.05)]"
        onClick={() => bump(-10)}
        aria-label="Zoom out"
      >
        −
      </button>
      <button
        type="button"
        className="h-7 w-7 rounded-full border border-[var(--border-panel)] hover:bg-[rgba(255,255,255,0.05)]"
        onClick={() => bump(10)}
        aria-label="Zoom in"
      >
        +
      </button>
      <span className="w-px h-5 bg-[var(--border-panel)] mx-1" />
      <HudKey label="f" hint="fit" />
      <HudKey label="space" hint="pan" />
      <HudKey label="esc" hint="clear" />
    </div>
  );
}

function HudKey({ label, hint }: { label: string; hint: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-1.5 lowercase">
      <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-full border border-[var(--border-panel)] bg-[rgba(17,19,14,0.5)]">
        {label}
      </kbd>
      <span className="text-[var(--text-muted)]">{hint}</span>
    </span>
  );
}