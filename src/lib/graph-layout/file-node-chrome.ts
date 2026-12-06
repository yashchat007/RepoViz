/** Shared file-node dimensions (layout spacing must match rendered card). */

export const FILE_NODE_WIDTH = 284;
export const FILE_NODE_HEIGHT = 118;

export const READABLE_MIN_ZOOM = 0.52;
export const FIT_VIEW_MAX_ZOOM = 0.78;

export type FileNodeLod = "compact" | "full";

/** @deprecated Use viewport LOD context with hysteresis (viewport-lod.ts). */
export function lodForZoom(zoom: number): FileNodeLod {
  return zoom >= 0.58 ? "full" : "compact";
}

export function summarySnippet(summary: string, maxChars = 110): string {
  const text = summary.trim().replace(/\s+/g, " ");
  if (!text) return "";
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1).trim()}…`;
}