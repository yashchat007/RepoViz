"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

import { inferFileFlowRole } from "@/lib/graph-layout/file-role";

export type FileNodeData = {
  path: string;
  category?: string;
  metrics?: string;
  selected?: boolean;
  dimmed?: boolean;
  focused?: boolean;
  ghost?: boolean;
  ready?: boolean;
  animateReducedMotion?: boolean;
  onSelect?: (path: string) => void;
};

function roleSubtitle(path: string, category?: string): string {
  const role = inferFileFlowRole(path, category);
  const parent = path.split("/").slice(-2, -1)[0];
  return (parent ?? role).toLowerCase();
}

function FileNodeComponent({ data }: NodeProps) {
  const d = data as FileNodeData;
  const filename = d.path.split("/").pop() ?? d.path;
  const selected = Boolean(d.selected);
  const highlighted = selected || d.focused;
  const ghost = Boolean(d.ghost);
  const ready = Boolean(d.ready);
  const canClick = ready && !ghost;

  return (
    <div
      className="relative transition-opacity duration-200"
      style={{ opacity: d.dimmed ? 0.38 : ghost ? 0.55 : 1 }}
    >
      {highlighted && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[140px] rounded-3xl pointer-events-none"
          style={{
            background: `radial-gradient(ellipse, var(--accent-glow) 0%, transparent 72%)`,
          }}
          aria-hidden
        />
      )}
      <button
        type="button"
        disabled={!canClick}
        onClick={() => canClick && d.onSelect?.(d.path)}
        className={[
          "repoviz-node relative w-[248px] text-left rounded-2xl px-4 py-3.5 transition-all",
          "bg-[var(--file-fill)]",
          ghost && !d.animateReducedMotion ? "repoviz-node-ghost" : "",
          ready ? "repoviz-node-ready" : "",
          highlighted
            ? "border border-[var(--accent)] shadow-[0_0_32px_rgba(192,240,70,0.28)]"
            : ghost
              ? "border border-dashed border-[rgba(192,240,70,0.22)]"
              : "border border-[var(--file-border)] hover:border-[rgba(255,255,255,0.16)]",
          !canClick ? "cursor-default" : "cursor-pointer",
        ].join(" ")}
      >
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="!left-[-7px] !w-3.5 !h-3.5 !opacity-100 !bg-[var(--bg-surface)] !border-2 !border-[rgba(192,240,70,0.55)] !rounded-full !shadow-[0_0_10px_rgba(192,240,70,0.45)]"
        />
        <p className="font-medium text-[15px] leading-tight tracking-tight text-[var(--text-primary)] truncate">
          {filename}
        </p>
        <p className="font-mono text-[12px] text-[var(--text-muted)] mt-1.5 lowercase truncate">
          {roleSubtitle(d.path, d.category)}
        </p>
        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="!right-[-7px] !w-3.5 !h-3.5 !opacity-100 !bg-[var(--bg-surface)] !border-2 !border-[rgba(192,240,70,0.55)] !rounded-full !shadow-[0_0_10px_rgba(192,240,70,0.45)]"
        />
      </button>
    </div>
  );
}

export const FileNode = memo(FileNodeComponent);