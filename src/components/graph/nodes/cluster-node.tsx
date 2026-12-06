"use client";

import type { NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClusterNodeData = {
  label: string;
};

function ClusterNodeComponent({ data }: NodeProps) {
  const d = data as ClusterNodeData;

  return (
    <div className="w-full h-full rounded-xl border border-dashed border-[var(--border-panel)] bg-white/25 pointer-events-none">
      <span className="absolute left-3 top-2 repoviz-section-label text-[9px] text-[var(--text-muted)]">
        {d.label}
      </span>
    </div>
  );
}

export const ClusterNode = memo(ClusterNodeComponent);