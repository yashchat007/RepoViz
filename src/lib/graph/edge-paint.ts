import type { RoutedFileEdge } from "@/lib/graph/assign-edge-handles";

export type EdgePaint = {
  opacity: number;
  showLabel: boolean;
  bright: boolean;
  dimmed: boolean;
  direction: "outgoing" | "incoming" | "neutral";
  pulseSelected: boolean;
};

export function paintFileEdge(
  edge: RoutedFileEdge,
  focusId: string | null,
  showAllEdges: boolean,
  visibleIds: Set<string>,
  focusLocked: boolean,
): EdgePaint {
  if (!visibleIds.has(edge.source) || !visibleIds.has(edge.target)) {
    return {
      opacity: 0,
      showLabel: false,
      bright: false,
      dimmed: true,
      direction: "neutral",
      pulseSelected: false,
    };
  }

  if (!focusId) {
    if (showAllEdges) {
      return {
        opacity: 0.78,
        showLabel: false,
        bright: false,
        dimmed: false,
        direction: "neutral",
        pulseSelected: false,
      };
    }
    return {
      opacity: 0.52,
      showLabel: false,
      bright: false,
      dimmed: false,
      direction: "neutral",
      pulseSelected: false,
    };
  }

  const outgoing = edge.source === focusId;
  const incoming = edge.target === focusId;
  const incident = outgoing || incoming;

  if (!incident) {
    return {
      opacity: focusLocked ? 0.06 : 0.12,
      showLabel: false,
      bright: false,
      dimmed: true,
      direction: "neutral",
      pulseSelected: false,
    };
  }

  return {
    opacity: outgoing ? 1 : 0.95,
    showLabel: true,
    bright: true,
    dimmed: false,
    direction: outgoing ? "outgoing" : "incoming",
    pulseSelected: focusLocked && outgoing,
  };
}