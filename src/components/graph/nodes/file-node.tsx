"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo, useCallback, useMemo } from "react";

import { useGraphInteraction } from "@/components/graph/graph-interaction-context";
import { useStableViewportLod } from "@/components/graph/viewport-lod-context";
import { handleOffsetPercent } from "@/lib/graph/assign-edge-handles";
import { inferFileFlowRole } from "@/lib/graph-layout/file-role";
import {
  FILE_NODE_HEIGHT,
  FILE_NODE_WIDTH,
  summarySnippet,
} from "@/lib/graph-layout/file-node-chrome";

export type FileNodeData = {
  path: string;
  category?: string;
  summary?: string;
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

function roleLabel(path: string, category?: string): string {
  const role = inferFileFlowRole(path, category);
  if (category) return category.toLowerCase();
  return role.toLowerCase();
}

function FileNodeComponent({ id, data }: NodeProps) {
  const d = data as FileNodeData;
  const { isNeighborOfFocus } = useGraphInteraction();
  const lod = useStableViewportLod();

  const filename = d.path.split("/").pop() ?? d.path;
  const selected = Boolean(d.selected);
  const ghost = Boolean(d.ghost);
  const ready = d.ready !== false && !ghost;
  const inCount = Math.max(1, d.inHandleCount ?? 1);
  const outCount = Math.max(1, d.outHandleCount ?? 1);
  const chip = roleLabel(d.path, d.category);
  const snippet = useMemo(() => {
    if (d.summarized === false) return "Not summarized yet — open inspector for details.";
    return summarySnippet(d.summary ?? "");
  }, [d.summary, d.summarized]);

  const onClick = useCallback(() => {
    if (ready) d.onSelect?.(d.path);
  }, [d, ready]);

  const compact = lod === "compact";
  const dimmed = d.dimmed === true || !isNeighborOfFocus(id);

  return (
    <div
      className="relative repoviz-file-node"
      style={{
        opacity: dimmed ? 0.42 : ghost ? 0.58 : 1,
        width: FILE_NODE_WIDTH,
        height: FILE_NODE_HEIGHT,
      }}
      data-selected={selected ? "true" : undefined}
      data-lod={lod}
    >
      <button
        type="button"
        onClick={onClick}
        className={[
          "repoviz-node repoviz-node-interactive relative w-full text-left rounded-2xl border",
          compact ? "px-3.5 py-2.5" : "px-4 py-3",
          "bg-[rgba(14,16,12,0.94)] shadow-[0_8px_28px_rgba(0,0,0,0.35)]",
          ghost && !d.animateReducedMotion ? "repoviz-node-ghost" : "",
          ready ? "repoviz-node-ready" : "",
          selected
            ? "border-[var(--accent)] repoviz-node-selected"
            : ghost
              ? "border-dashed border-[rgba(192,240,70,0.22)]"
              : "border-[rgba(255,255,255,0.12)]",
          ready ? "cursor-pointer" : "cursor-default",
        ].join(" ")}
        style={{ height: FILE_NODE_HEIGHT }}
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

        <div className="flex items-start justify-between gap-2 pointer-events-none">
          <p
            className={[
              "font-semibold leading-tight tracking-tight text-[var(--text-primary)] truncate flex-1",
              compact ? "text-[18px]" : "text-[17px]",
            ].join(" ")}
            title={d.path}
          >
            {filename}
          </p>
          <span
            className={[
              "shrink-0 font-mono lowercase rounded-md border px-1.5 py-0.5",
              compact ? "text-[9px]" : "text-[10px]",
              d.summarized === false
                ? "text-[#ffc14d] border-[rgba(255,193,77,0.35)]"
                : "text-[var(--accent)] border-[rgba(192,240,70,0.28)]",
            ].join(" ")}
          >
            {d.summarized === false ? "not summarized" : chip}
          </span>
        </div>

        <p
          className={[
            "mt-2 text-[13px] leading-snug pointer-events-none line-clamp-2",
            compact ? "opacity-0 h-0 mt-0 overflow-hidden" : "",
            snippet ? "text-[var(--text-secondary)]" : "text-[var(--text-muted)] italic",
          ].join(" ")}
          aria-hidden={compact}
        >
          {!compact ? snippet || "No summary snippet yet." : ""}
        </p>

        {Array.from({ length: outCount }, (_, i) => (
          <Handle
            key={`out-${id}-${i}`}
            type="source"
            position={Position.Right}
            id={`out-${i}`}
            style={{
              top: handleOffsetPercent(i, outCount),
              right: -6,
            }}
            className="!w-2.5 !h-2.5 !opacity-90 !bg-[var(--bg-surface)] !border !border-[rgba(192,240,70,0.5)] !rounded-full"
          />
        ))}
      </button>
    </div>
  );
}

export const FileNode = memo(FileNodeComponent);