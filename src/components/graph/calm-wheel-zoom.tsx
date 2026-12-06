"use client";

import { useOptionsStore, useReactFlow } from "@xyflow/react";
import { useEffect } from "react";

const WHEEL_ZOOM_STEP = 0.12;
const PINCH_SENSITIVITY = 0.0018;
const MIN_ZOOM = 0.38;
const MAX_ZOOM = 1.6;

/**
 * Mouse wheel and trackpad-pinch zoom with capped steps; pixel-delta scroll pans via panOnScroll.
 */
export function CalmWheelZoom() {
  const { getViewport, setViewport } = useReactFlow();
  const domNode = useOptionsStore((s) => s.domNode);

  useEffect(() => {
    const root = domNode;
    if (!root) return;
    const pane = root.querySelector(".react-flow__pane");
    const target = pane ?? root;

    const onWheel: EventListener = (evt) => {
      const e = evt as WheelEvent;
      const pinch = e.ctrlKey || e.metaKey;
      const pixelPan =
        !pinch &&
        e.deltaMode === WheelEvent.DOM_DELTA_PIXEL &&
        Math.abs(e.deltaY) + Math.abs(e.deltaX) > 0 &&
        Math.max(Math.abs(e.deltaY), Math.abs(e.deltaX)) < 52;

      if (pixelPan) return;

      e.preventDefault();
      e.stopPropagation();

      const { x, y, zoom } = getViewport();
      let nextZoom: number;
      if (pinch) {
        nextZoom = zoom * (1 - e.deltaY * PINCH_SENSITIVITY);
      } else {
        const factor = e.deltaY > 0 ? 1 - WHEEL_ZOOM_STEP : 1 + WHEEL_ZOOM_STEP;
        nextZoom = zoom * factor;
      }
      nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
      if (Math.abs(nextZoom - zoom) < 1e-4) return;

      const rect = root.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const scale = nextZoom / zoom;
      const nx = mx - (mx - x) * scale;
      const ny = my - (my - y) * scale;
      setViewport({ x: nx, y: ny, zoom: nextZoom }, { duration: 0 });
    };

    target.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => target.removeEventListener("wheel", onWheel, { capture: true });
  }, [domNode, getViewport, setViewport]);

  return null;
}