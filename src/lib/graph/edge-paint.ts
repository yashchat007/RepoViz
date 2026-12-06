import type { RoutedFileEdge } from "@/lib/graph/assign-edge-handles";

import { strokeForCluster } from "./cluster-edge-colors";

export type EdgePaint = {
  opacity: number;
  showLabel: boolean;
  bright: boolean;
  dimmed: boolean;
  direction: "outgoing" | "incoming" | "neutral";
  pulseSelected: boolean;
  thin: boolean;
  hidden: boolean;
  stroke: string;
  strokeWidth: number;
  dashed: boolean;
  showArrow: boolean;
};

export function paintFileEdge(
  edge: RoutedFileEdge,
  focusId: string | null,
  showAllEdges: boolean,
  visibleIds: ReadonlySet<string>,
  focusLocked: boolean,
  options?: { bundled?: boolean; sourceClusterKey?: string },
): EdgePaint {
  const clusterStroke = strokeForCluster(options?.sourceClusterKey);
  const isImport = edge.verb === "imports" || edge.verb === "fetches";
  const restStyle = {
    stroke: clusterStroke,
    strokeWidth: isImport ? 2.15 : 2,
    dashed: !isImport,
    showArrow: true,
  };

  if (!visibleIds.has(edge.source) || !visibleIds.has(edge.target)) {
    return {
      opacity: 0,
      showLabel: false,
      bright: false,
      dimmed: true,
      direction: "neutral",
      pulseSelected: false,
      thin: true,
      hidden: true,
      ...restStyle,
    };
  }

  if (options?.bundled) {
    if (focusId) {
      return {
        opacity: 0.14,
        showLabel: false,
        bright: false,
        dimmed: true,
        direction: "neutral",
        pulseSelected: false,
        thin: true,
        hidden: false,
        stroke: "rgba(170,180,165,0.75)",
        strokeWidth: 1.5,
        dashed: true,
        showArrow: false,
      };
    }
    return {
      opacity: 0.34,
      showLabel: true,
      bright: false,
      dimmed: false,
      direction: "neutral",
      pulseSelected: false,
      thin: false,
      hidden: false,
      stroke: "rgba(170,180,165,0.85)",
      strokeWidth: 1.65,
      dashed: true,
      showArrow: true,
    };
  }

  if (!focusId) {
    return {
      opacity: showAllEdges ? 0.38 : 0.5,
      showLabel: false,
      bright: false,
      dimmed: false,
      direction: "neutral",
      pulseSelected: false,
      thin: false,
      hidden: false,
      ...restStyle,
    };
  }

  const outgoing = edge.source === focusId;
  const incoming = edge.target === focusId;
  const incident = outgoing || incoming;

  if (!incident) {
    return {
      opacity: 0.16,
      showLabel: false,
      bright: false,
      dimmed: true,
      direction: "neutral",
      pulseSelected: false,
      thin: false,
      hidden: false,
      stroke: clusterStroke,
      strokeWidth: 1.6,
      dashed: !isImport,
      showArrow: false,
    };
  }

  return {
    opacity: 0.95,
    showLabel: true,
    bright: true,
    dimmed: false,
    direction: outgoing ? "outgoing" : "incoming",
    pulseSelected: focusLocked && outgoing,
    thin: false,
    hidden: false,
    stroke: outgoing ? "#d8ff70" : "#6ec8ff",
    strokeWidth: 3.2,
    dashed: false,
    showArrow: true,
  };
}