"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo, useCallback } from "react";

import { handleOffsetPercent } from "@/lib/graph/assign-edge-handles";
import { inferFileFlowRole } from "@/lib/graph-layout/file-role";

export type FileNodeData = {
  path: string;
  category?: string;
  metrics?: string;
  summarized?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  ghost?: boolean;
  ready?: boolean;
  animateReducedMotion?: boolean;
  inHandleCount?: number;
  outHandleCount?: number;
  onSelect?: (path: string) => void;
};

function roleSubtitle(path: string, category?: string): string {
  const role = inferFileFlowRole(path, category);
  const parent = path.split("/").slice(-2, -1)[0];
  return (parent ?? role).toLowerCase();
}

function FileNodeComponent({ id, data }: NodeProps) {
  const d = data as FileNodeData;
  const filename = d.path.split("/").pop() ?? d.path;
  const selected = Boolean(d.selected);
  const ghost = Boolean(d.ghost);
  const ready = d.ready !== false && !ghost;
  const inCount = Math.max(1, d.inHandleCount ?? 1);
  const outCount = Math.max(1, d.outHandleCount ?? 1);

  const onClick = useCallback(() => {
    if (ready) d.onSelect?.(d.path);
  }, [d, ready]);

  return (
    <div
      className="relative repoviz-file-node"
      style={{ opacity: d.dimmed ? 0.45 : ghost ? 0.58 : 1 }}
      data-selected={selected ? "true" : undefined}
    >
      <button
        type="button"
        onClick={onClick}
        className={[
          "repoviz-node repoviz-node-interactive relative w-[248px] text-left rounded-2xl px-4 py-3.5",
          "bg-[var(--file-fill)] border",
          ghost && !d.animateReducedMotion ? "repoviz-node-ghost" : "",
          ready ? "repoviz-node-ready" : "",
          selected
            ? "border-[var(--accent)] repoviz-node-selected"
            : ghost
              ? "border-dashed border-[rgba(192,240,70,0.22)]"
              : "border-[var(--file-border)]",
          ready ? "cursor-pointer" : "cursor-default",
        ].join(" ")}
      >
        {Array.from({ length: inCount }, (_, i) => (
          <Handle
            key={`in-${id}-${i}`}
            type="target"
            position={Position.Left}
            id={`in-${i}`}
            className="!w-2.5 !h-2.5 !opacity-90 !bg-[var(--bg-surface)] !border !border-[rgba(192,240,70,0.5)] !rounded-full"
            style={{
              top: handleOffsetPercent(i, inCount),
              left: -6,
            }}
          />
        ))}
        <p className="font-medium text-[15px] leading-tight tracking-tight text-[var(--text-primary)] truncate pointer-events-none">
          {filename}
        </p>
        <p className="font-mono text-[12px] text-[var(--text-muted)] mt-1.5 lowercase truncate pointer-events-none">
          {d.summarized === false ? "not summarized" : roleSubtitle(d.path, d.category)}
        </p>
        {Array.from({ length: outCount }, (_, i) => (
          <Handle
            key={`out-${id}-${i}`}
            type="source"
            position={Position.Right}
            id={`out-${i}`}
            className="!w-2.5 !h-2.5 !opacity-90 !bg-[var(--bg-surface)] !border !border-[rgba(192,240,70,0.5)] !rounded-full"
            style={{
              top: handleOffsetPercent(i, outCount),
              right: -6,
            }}
          />
        ))}
      </button>
    </div>
  );
}

export const FileNode = memo(FileNodeComponent);