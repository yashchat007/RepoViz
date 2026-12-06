"use client";

import type { NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClusterNodeData = {
  label: string;
};

function ClusterNodeComponent({ data }: NodeProps) {
  const d = data as ClusterNodeData;

  return (
    <div className="w-full h-full rounded-2xl border border-[rgba(255,255,255,0.04)] bg-[rgba(17,19,14,0.35)] pointer-events-none">
      <span className="absolute left-3 top-2 font-mono text-[9px] lowercase text-[var(--text-muted)]">
        {d.label}
      </span>
    </div>
  );
}

export const ClusterNode = memo(ClusterNodeComponent);