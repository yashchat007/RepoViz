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
  const showLabel = edgeData?.showLabel !== false && opacity > 0.32;
  const glowFilter = bright
    ? "drop-shadow(0 0 10px rgba(192,240,70,0.95)) drop-shadow(0 0 3px rgba(192,240,70,1))"
    : "drop-shadow(0 0 6px rgba(192,240,70,0.4))";

  return (
    <>
      <path
        d={edgePath}
        fill="none"
        stroke="rgba(192,240,70,0.35)"
        strokeWidth={bright ? 10 : 7}
        style={{
          opacity: opacity * (bright ? 0.55 : 0.4),
          filter: "blur(5px)",
          pointerEvents: "none",
        }}
      />
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        className={bright ? "repoviz-edge-wire repoviz-edge-wire--bright" : "repoviz-edge-wire"}
        style={{
          stroke: bright ? "var(--edge-bright)" : "rgba(192, 240, 70, 0.62)",
          strokeWidth: bright ? 2.5 : 2,
          opacity,
          filter: glowFilter,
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
            className="repoviz-mono-chip py-1 px-2.5 text-[11px]"
          >
            {String(label)}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}