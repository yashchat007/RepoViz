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
          ? "border-dashed border-[rgba(255,255,255,0.1)] bg-[rgba(17,19,14,0.28)]"
          : "border-[rgba(255,255,255,0.07)] bg-[rgba(17,19,14,0.42)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.02)]",
      ].join(" ")}
    >
      <span className="absolute left-3 top-2 font-mono text-[10px] lowercase tracking-wide text-[rgba(192,240,70,0.55)]">
        {d.label}
      </span>
    </div>
  );
}

export const ClusterNode = memo(ClusterNodeComponent);