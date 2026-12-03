"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

export type FileNodeData = {
  path: string;
  category?: string;
  metrics?: string;
  selected?: boolean;
  dimmed?: boolean;
  onSelect?: (path: string) => void;
};

function FileNodeComponent({ data }: NodeProps) {
  const d = data as FileNodeData;
  const filename = d.path.split("/").pop() ?? d.path;
  const selected = Boolean(d.selected);

  return (
    <div
      className="relative transition-opacity duration-200"
      style={{ opacity: d.dimmed ? 0.4 : 1 }}
    >
      {selected && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[120px] h-[120px] rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)`,
          }}
          aria-hidden
        />
      )}
      <button
        type="button"
        onClick={() => d.onSelect?.(d.path)}
        className={[
          "repoviz-node relative w-[176px] text-left rounded-[10px] px-3 py-2.5 transition-all",
          "bg-[var(--file-fill)]",
          selected
            ? "border-2 border-[var(--accent)]"
            : "border border-[var(--file-border)] hover:border-[#bdb5c9]",
        ].join(" ")}
      >
        <Handle
          type="target"
          position={Position.Top}
          id="top"
          className="!opacity-0 !w-1 !h-1"
        />
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-[13px] tracking-tight text-[var(--text-primary)] truncate">
            {filename}
          </p>
          {d.category && (
            <span
              className="shrink-0 text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded"
              style={{
                background: "var(--file-pill-bg)",
                color: "var(--file-pill-text)",
              }}
            >
              {d.category}
            </span>
          )}
        </div>
        {d.metrics && (
          <p className="font-mono text-[10px] text-[var(--text-muted)] mt-1.5 tabular-nums">
            {d.metrics}
          </p>
        )}
        <Handle
          type="source"
          position={Position.Bottom}
          id="bottom"
          className="!opacity-0 !w-1 !h-1"
        />
      </button>
    </div>
  );
}

export const FileNode = memo(FileNodeComponent);