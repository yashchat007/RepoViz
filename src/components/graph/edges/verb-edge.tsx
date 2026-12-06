"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  type EdgeProps,
  getBezierPath,
} from "@xyflow/react";

type VerbEdgeData = {
  showLabel?: boolean;
  bright?: boolean;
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
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const edgeData = data as VerbEdgeData | undefined;
  const opacityRaw = style?.opacity;
  const opacity =
    typeof opacityRaw === "number" ? opacityRaw : opacityRaw != null ? Number(opacityRaw) || 1 : 1;
  const bright = Boolean(edgeData?.bright);
  const stroke = bright ? "var(--edge-bright)" : "var(--edge-stroke)";
  const showLabel = edgeData?.showLabel !== false && opacity > 0.35;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke,
          strokeWidth: bright ? 2 : 1.5,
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
            className="repoviz-mono-chip py-0.5 px-2 text-[9px]"
          >
            {String(label)}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}