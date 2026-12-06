"use client";

import { useViewportStore } from "@xyflow/react";
import { useEffect, useRef, useState } from "react";

import type { FileNodeLod } from "@/lib/graph-layout/file-node-chrome";
import {
  initialViewportLod,
  nextViewportLod,
} from "@/lib/graph-layout/viewport-lod";

/**
 * LOD from viewport zoom only (transform[2]) with hysteresis — safe inside file nodes.
 */
export function useStableViewportLod(): FileNodeLod {
  const zoom = useViewportStore((s) => s.transform[2]);
  const lodRef = useRef<FileNodeLod>(initialViewportLod(zoom));
  const [lod, setLod] = useState<FileNodeLod>(lodRef.current);

  useEffect(() => {
    const next = nextViewportLod(lodRef.current, zoom);
    if (next === lodRef.current) return;
    lodRef.current = next;
    setLod(next);
  }, [zoom]);

  return lod;
}