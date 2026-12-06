"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useResizableWidth(
  storageKey: string,
  defaultWidth: number,
  min: number,
  max: number,
) {
  const [width, setWidth] = useState(defaultWidth);
  const start = useRef({ x: 0, w: defaultWidth });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const n = Number(raw);
        if (Number.isFinite(n)) setWidth(Math.min(max, Math.max(min, n)));
      }
    } catch {
      /* ignore */
    }
  }, [storageKey, min, max]);

  const widthRef = useRef(width);
  widthRef.current = width;

  const onResizeHandlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      start.current = { x: e.clientX, w: widthRef.current };
      const onMove = (ev: PointerEvent) => {
        const delta = ev.clientX - start.current.x;
        const next = Math.min(max, Math.max(min, start.current.w + delta));
        widthRef.current = next;
        setWidth(next);
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        try {
          localStorage.setItem(storageKey, String(widthRef.current));
        } catch {
          /* ignore */
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [min, max, storageKey],
  );

  return { width, setWidth, onResizeHandlePointerDown };
}