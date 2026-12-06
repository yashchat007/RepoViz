"use client";

const ITEMS = [
  { color: "#c0f046", label: "imports", style: "solid" },
  { color: "#ffc14d", label: "calls", style: "dashed" },
  { color: "#5adcff", label: "fetches", style: "dashed" },
  { color: "#a0aa96", label: "other", style: "dotted" },
] as const;

export function EdgeLegend() {
  return (
    <div
      className="repoviz-frosted pointer-events-none absolute right-4 bottom-4 z-10 flex flex-wrap gap-2 rounded-xl border border-[var(--border-panel)] px-3 py-2 max-w-[min(100%,20rem)]"
      aria-label="Edge legend"
    >
      {ITEMS.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1.5 font-mono text-[9px] lowercase text-[var(--text-muted)]"
        >
          <svg width="28" height="10" aria-hidden>
            <line
              x1="0"
              y1="5"
              x2="20"
              y2="5"
              stroke={item.color}
              strokeWidth="2"
              strokeDasharray={item.style === "dashed" ? "4 3" : item.style === "dotted" ? "1 3" : undefined}
            />
            <polygon points="22,5 18,2 18,8" fill={item.color} />
          </svg>
          {item.label}
        </span>
      ))}
    </div>
  );
}