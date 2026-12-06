"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  type EdgeProps,
  getBezierPath,
  useReactFlow,
} from "@xyflow/react";
import { memo, useState } from "react";

import {
  curvatureForEdge,
  edgeSentence,
  styleForEdgeVerb,
  type EdgeKind,
} from "@/lib/graph/edge-styles";

export type FlowEdgeData = {
  verb?: string;
  sourcePath?: string;
  targetPath?: string;
  showLabel?: boolean;
  bright?: boolean;
  dimmed?: boolean;
  direction?: "outgoing" | "incoming" | "neutral";
  curvatureIndex?: number;
  parallelCount?: number;
  pulseSelected?: boolean;
};

function FlowEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style,
}: EdgeProps) {
  const edgeData = data as FlowEdgeData | undefined;
  const verb = edgeData?.verb ?? "imports";
  const visual = styleForEdgeVerb(verb);
  const curvature = curvatureForEdge(
    edgeData?.curvatureIndex ?? 0,
    edgeData?.parallelCount ?? 1,
  );

  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature,
  });

  const { getZoom } = useReactFlow();
  const zoom = getZoom();
  const [hovered, setHovered] = useState(false);

  const opacityRaw = style?.opacity;
  const baseOpacity =
    typeof opacityRaw === "number"
      ? opacityRaw
      : opacityRaw != null
        ? Number(opacityRaw) || 1
        : 1;
  const dimmed = Boolean(edgeData?.dimmed);
  const opacity = dimmed ? baseOpacity * 0.14 : baseOpacity;

  const sentence =
    edgeData?.sourcePath && edgeData?.targetPath
      ? edgeSentence(edgeData.sourcePath, edgeData.targetPath, verb)
      : String(verb);

  const showChip = zoom >= 0.42 && Boolean(edgeData?.showLabel) && opacity > 0.2;
  const showHoverLine = hovered || Boolean(edgeData?.bright);

  let stroke = visual.stroke;
  if (edgeData?.direction === "outgoing" && !dimmed) {
    stroke = visual.kind === "import" ? "rgba(212,255,82,1)" : visual.stroke;
  }
  if (edgeData?.direction === "incoming" && !dimmed) {
    stroke = visual.kind === "import" ? "rgba(140,200,60,0.95)" : visual.stroke;
  }

  return (
    <>
      <g
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ pointerEvents: "stroke" }}
      >
        <path
          d={path}
          fill="none"
          stroke={visual.glow}
          strokeWidth={8}
          strokeLinecap="round"
          opacity={opacity * (showHoverLine ? 0.5 : 0.25)}
          style={{ pointerEvents: "none", filter: "blur(4px)" }}
        />
        <BaseEdge
          id={id}
          path={path}
          interactionWidth={18}
          markerEnd={`url(#repoviz-arrow-${markerId(visual.kind)})`}
          style={{
            stroke,
            strokeWidth: showHoverLine ? 2.6 : 2,
            strokeDasharray: visual.dashed ? "7 5" : undefined,
            opacity,
            animation: edgeData?.pulseSelected && visual.pulse ? "repoviz-edge-pulse-travel 1.4s linear infinite" : undefined,
          }}
          className={visual.pulse && edgeData?.bright ? "repoviz-edge-flow--pulse" : undefined}
        />
      </g>
      {(showChip || hovered) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              opacity: hovered ? 1 : opacity,
              pointerEvents: "none",
              maxWidth: 280,
            }}
            className={[
              "font-mono text-[10px] lowercase px-2 py-1 rounded-lg border",
              hovered
                ? "bg-[var(--bg-surface-2)] border-[var(--accent)] text-[var(--text-primary)]"
                : "bg-[rgba(17,19,14,0.85)] border-[var(--border-panel)] text-[var(--text-muted)]",
            ].join(" ")}
          >
            {sentence}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

function markerId(kind: EdgeKind): string {
  return kind;
}

export const FlowEdge = memo(FlowEdgeComponent);