"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  type EdgeProps,
  getBezierPath,
  useReactFlow,
} from "@xyflow/react";
import { memo, useState } from "react";

import { useGraphInteraction } from "@/components/graph/graph-interaction-context";
import { paintFileEdge } from "@/lib/graph/edge-paint";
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
  thin?: boolean;
  bundled?: boolean;
  bundleCount?: number;
  sourceClusterKey?: string;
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
}: EdgeProps) {
  const edgeData = data as FlowEdgeData | undefined;
  const { focusPath, showAllEdges, visibleIds, focusLocked } = useGraphInteraction();
  const { getZoom } = useReactFlow();
  const [hovered, setHovered] = useState(false);

  const verb = edgeData?.verb ?? "imports";
  const sourcePath = edgeData?.sourcePath ?? "";
  const targetPath = edgeData?.targetPath ?? "";
  const bundled = Boolean(edgeData?.bundled);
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

  const zoom = getZoom();

  const paint = paintFileEdge(
    {
      id,
      source: sourcePath,
      target: targetPath,
      verb,
      sourceHandle: "out-0",
      targetHandle: "in-0",
      curvatureIndex: edgeData?.curvatureIndex ?? 0,
      parallelCount: edgeData?.parallelCount ?? 1,
    },
    focusPath,
    showAllEdges,
    visibleIds,
    focusLocked,
    { bundled, sourceClusterKey: edgeData?.sourceClusterKey },
  );

  if (paint.hidden && paint.opacity === 0) {
    return (
      <BaseEdge
        id={id}
        path={path}
        interactionWidth={0}
        style={{ opacity: 0, pointerEvents: "none" }}
      />
    );
  }

  const baseOpacity = paint.opacity;
  const dimmed = paint.dimmed;
  const opacity = dimmed ? baseOpacity * 0.55 : baseOpacity;

  const sentence =
    edgeData?.sourcePath && edgeData?.targetPath
      ? edgeSentence(edgeData.sourcePath, edgeData.targetPath, verb)
      : String(verb);

  const showChip = zoom >= 0.42 && paint.showLabel && opacity > 0.2;
  const showHoverLine = hovered || paint.bright;

  const stroke = paint.stroke;
  const strokeWidth = paint.strokeWidth;
  const dash = paint.dashed ? (bundled ? "6 4" : "7 5") : undefined;

  const labelText = bundled
    ? `${edgeData?.bundleCount ?? 0} cross-cluster links`
    : sentence;

  return (
    <>
      <g
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ pointerEvents: paint.thin && !bundled ? "stroke" : "stroke" }}
      >
        {showHoverLine && (
          <path
            d={path}
            fill="none"
            stroke={visual.glow}
            strokeWidth={12}
            strokeLinecap="round"
            opacity={opacity * 0.45}
            style={{ pointerEvents: "none", filter: "blur(4px)" }}
          />
        )}
        <BaseEdge
          id={id}
          path={path}
          interactionWidth={paint.thin ? 10 : 18}
          markerEnd={
            paint.showArrow
              ? `url(#repoviz-arrow-${markerId(visual.kind)})`
              : undefined
          }
          style={{
            stroke,
            strokeWidth: showHoverLine ? strokeWidth + 0.5 : strokeWidth,
            strokeDasharray: dash,
            opacity,
          }}
        />
      </g>
      {(showChip || hovered || (bundled && opacity > 0.3)) && (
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
              hovered || paint.bright
                ? "bg-[var(--bg-surface-2)] border-[var(--accent)] text-[var(--text-primary)]"
                : "bg-[rgba(17,19,14,0.85)] border-[var(--border-panel)] text-[var(--text-muted)]",
            ].join(" ")}
          >
            {labelText}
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