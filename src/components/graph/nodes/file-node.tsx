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

  return (
    <div
      className="relative transition-opacity duration-200"
      style={{ opacity: d.dimmed ? 0.38 : 1 }}
    >
      {highlighted && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[140px] h-[100px] rounded-2xl pointer-events-none"
          style={{
            background: `radial-gradient(ellipse, var(--accent-glow) 0%, transparent 72%)`,
          }}
          aria-hidden
        />
      )}
      <button
        type="button"
        onClick={() => d.onSelect?.(d.path)}
        className={[
          "repoviz-node relative w-[188px] text-left rounded-[14px] px-3.5 py-2.5 transition-all",
          "bg-[var(--file-fill)]",
          highlighted
            ? "border border-[var(--accent)] shadow-[0_0_24px_rgba(192,240,70,0.2)]"
            : "border border-[var(--file-border)] hover:border-[rgba(255,255,255,0.16)]",
        ].join(" ")}
      >
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="!left-[-5px] !w-2.5 !h-2.5 !opacity-100 !bg-[var(--bg-deep)] !border !border-[rgba(255,255,255,0.2)] !rounded-full"
        />
        <p className="font-medium text-[13px] tracking-tight text-[var(--text-primary)] truncate">
          {filename}
        </p>
        <p className="font-mono text-[10px] text-[var(--text-muted)] mt-1 lowercase truncate">
          {roleSubtitle(d.path, d.category)}
        </p>
        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="!right-[-5px] !w-2.5 !h-2.5 !opacity-100 !bg-[var(--bg-deep)] !border !border-[rgba(255,255,255,0.2)] !rounded-full"
        />
      </button>
    </div>
  );
}

export const FileNode = memo(FileNodeComponent);