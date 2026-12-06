import type { FileNodeLod } from "./file-node-chrome";

/** Hysteresis thresholds — derived only from viewport zoom (transform[2]). */
export const LOD_ZOOM_FULL = 0.58;
export const LOD_ZOOM_COMPACT = 0.48;

export function nextViewportLod(current: FileNodeLod, zoom: number): FileNodeLod {
  if (current === "compact") {
    return zoom >= LOD_ZOOM_FULL ? "full" : "compact";
  }
  return zoom <= LOD_ZOOM_COMPACT ? "compact" : "full";
}

export function initialViewportLod(zoom: number): FileNodeLod {
  return zoom >= LOD_ZOOM_FULL ? "full" : "compact";
}