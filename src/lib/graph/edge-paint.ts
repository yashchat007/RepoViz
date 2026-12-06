import type { RoutedFileEdge } from "@/lib/graph/assign-edge-handles";

export type EdgePaint = {
  opacity: number;
  showLabel: boolean;
  bright: boolean;
  dimmed: boolean;
  direction: "outgoing" | "incoming" | "neutral";
  pulseSelected: boolean;
  thin: boolean;
  hidden: boolean;
};

export function paintFileEdge(
  edge: RoutedFileEdge,
  focusId: string | null,
  showAllEdges: boolean,
  visibleIds: ReadonlySet<string>,
  focusLocked: boolean,
  options?: { bundled?: boolean },
): EdgePaint {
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
    };
  }

  if (options?.bundled) {
    if (focusId) {
      return {
        opacity: 0.12,
        showLabel: false,
        bright: false,
        dimmed: true,
        direction: "neutral",
        pulseSelected: false,
        thin: true,
        hidden: false,
      };
    }
    return {
      opacity: 0.28,
      showLabel: true,
      bright: false,
      dimmed: false,
      direction: "neutral",
      pulseSelected: false,
      thin: false,
      hidden: false,
    };
  }

  if (!focusId) {
    const faint = {
      opacity: showAllEdges ? 0.1 : 0.055,
      showLabel: false,
      bright: false,
      dimmed: false,
      direction: "neutral" as const,
      pulseSelected: false,
      thin: true,
      hidden: false,
    };
    return faint;
  }

  const outgoing = edge.source === focusId;
  const incoming = edge.target === focusId;
  const incident = outgoing || incoming;

  if (!incident) {
    return {
      opacity: focusLocked ? 0 : 0.04,
      showLabel: false,
      bright: false,
      dimmed: true,
      direction: "neutral",
      pulseSelected: false,
      thin: true,
      hidden: true,
    };
  }

  return {
    opacity: 1,
    showLabel: true,
    bright: true,
    dimmed: false,
    direction: outgoing ? "outgoing" : "incoming",
    pulseSelected: focusLocked && outgoing,
    thin: false,
    hidden: false,
  };
}