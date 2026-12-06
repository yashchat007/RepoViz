"use client";

const ITEMS = [
  { color: "#c0f046", label: "imports", style: "solid" },
  { color: "#ffc14d", label: "calls", style: "dashed" },
  { color: "#5adcff", label: "fetches", style: "dashed" },
  { color: "#a0aa96", label: "other", style: "dotted" },
] as const;

export function EdgeLegend({ className = "" }: { className?: string }) {
  return (
    <div
      className={[
        "repoviz-frosted pointer-events-none flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-[var(--border-panel)] px-2.5 py-1",
        className,
      ].join(" ")}
      aria-label="Edge legend"
    >
      {ITEMS.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1 font-mono text-[8px] lowercase text-[var(--text-muted)]"
        >
          <svg width="22" height="8" aria-hidden>
            <line
              x1="0"
              y1="4"
              x2="16"
              y2="4"
              stroke={item.color}
              strokeWidth="1.5"
              strokeDasharray={item.style === "dashed" ? "3 2" : item.style === "dotted" ? "1 2" : undefined}
            />
            <polygon points="18,4 15,2 15,6" fill={item.color} />
          </svg>
          {item.label}
        </span>
      ))}
    </div>
  );
}