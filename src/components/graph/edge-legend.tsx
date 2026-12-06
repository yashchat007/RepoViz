"use client";

const VERBS = [
  { color: "#b8e86a", label: "imports", style: "solid" as const },
  { color: "#ffc14d", label: "calls", style: "dashed" as const },
] as const;

export function EdgeLegend({ className = "" }: { className?: string }) {
  return (
    <div
      className={[
        "repoviz-frosted pointer-events-none flex flex-col gap-1 rounded-xl border border-[var(--border-panel)] px-2.5 py-1.5 max-w-[14rem]",
        className,
      ].join(" ")}
      aria-label="Edge legend"
    >
      <p className="font-mono text-[7px] uppercase tracking-wider text-[var(--text-muted)]">
        edges · cluster hue = source island
      </p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {VERBS.map((item) => (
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
                strokeWidth="2"
                strokeDasharray={item.style === "dashed" ? "3 2" : undefined}
              />
              <polygon points="18,4 15,2 15,6" fill={item.color} />
            </svg>
            {item.label}
          </span>
        ))}
      </div>
      <p className="font-mono text-[7px] lowercase text-[var(--text-muted)] leading-snug">
        hover/select: <span className="text-[#d8ff70]">outgoing</span> ·{" "}
        <span className="text-[#6ec8ff]">incoming</span> · bundles dashed
      </p>
    </div>
  );
}