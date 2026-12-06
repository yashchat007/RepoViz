"use client";

import type { NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClusterNodeData = {
  label: string;
  muted?: boolean;
};

function ClusterNodeComponent({ data }: NodeProps) {
  const d = data as ClusterNodeData;

  return (
    <div
      className={[
        "w-full h-full rounded-2xl border pointer-events-none",
        d.muted
          ? "border-dashed border-[rgba(255,255,255,0.08)] bg-[rgba(17,19,14,0.25)]"
          : "border-[rgba(255,255,255,0.05)] bg-[rgba(17,19,14,0.35)]",
      ].join(" ")}
    >
      <span className="absolute left-3 top-2 font-mono text-[9px] lowercase text-[var(--text-muted)]">
        {d.label}
      </span>
    </div>
  );
}

export const ClusterNode = memo(ClusterNodeComponent);