"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  type EdgeProps,
  getSmoothStepPath,
} from "@xyflow/react";

type VerbEdgeData = {
  showLabel?: boolean;
};

export function VerbEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  markerEnd,
  style,
  data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const edgeData = data as VerbEdgeData | undefined;
  const opacityRaw = style?.opacity;
  const opacity =
    typeof opacityRaw === "number" ? opacityRaw : opacityRaw != null ? Number(opacityRaw) || 1 : 1;
  const showLabel = edgeData?.showLabel !== false && opacity > 0.35;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: "var(--edge-stroke)",
          strokeWidth: 1.5,
          ...style,
        }}
      />
      {label && showLabel && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: "all",
              opacity,
            }}
            className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border-panel)] text-[var(--text-muted)]"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}