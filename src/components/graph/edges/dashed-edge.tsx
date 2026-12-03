"use client";

import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

export function DashedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      className="dashed-file-class"
      style={{
        stroke: "var(--text-muted)",
        strokeWidth: 1.5,
        strokeDasharray: "6 5",
        ...style,
      }}
    />
  );
}