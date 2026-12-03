"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

export type FileNodeData = {
  path: string;
  summary: string;
  selected?: boolean;
  onSelect?: (path: string) => void;
};

function FileNodeComponent({ data }: NodeProps) {
  const d = data as FileNodeData;
  const filename = d.path.split("/").pop() ?? d.path;
  const selected = Boolean(d.selected);

  return (
    <div className="relative">
      {selected && (
        <div
          className="absolute -inset-3 rounded-2xl pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, var(--glow-peach) 0%, transparent 70%)",
          }}
          aria-hidden
        />
      )}
      <button
        type="button"
        onClick={() => d.onSelect?.(d.path)}
        className={[
          "relative w-[200px] text-left rounded-node px-3 py-2.5 transition-shadow",
          "bg-[var(--file-node-fill)]",
          selected
            ? "border-2 border-peach shadow-glow_peach"
            : "border border-[var(--file-node-stroke)]",
        ].join(" ")}
      >
        <Handle
          type="target"
          position={Position.Top}
          className="!bg-[var(--edge-stroke)] !w-2 !h-2 !border-0"
        />
        <p className="font-mono text-[11px] font-medium text-[#3d3834] truncate">
          {filename}
        </p>
        <p className="text-[11px] text-[#4a4440]/80 line-clamp-2 mt-1 leading-snug">
          {d.summary}
        </p>
        <Handle
          type="source"
          position={Position.Bottom}
          className="!bg-[var(--edge-stroke)] !w-2 !h-2 !border-0"
        />
      </button>
    </div>
  );
}

export const FileNode = memo(FileNodeComponent);