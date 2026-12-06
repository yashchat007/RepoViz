"use client";

import { useEffect, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import {
  type ClassLayoutResult,
  type FileLayoutResult,
  graphLayoutKey,
  layoutClassGraph,
  layoutFileGraph,
} from "@/lib/graph-layout/run-elk-layout";

type LayoutState = {
  file: FileLayoutResult;
  classLayer: ClassLayoutResult | null;
};

const layoutCache = new Map<string, LayoutState>();

export function useDualGraphLayout(
  fileGraph: FileGraph,
  classGraph: ClassGraph,
  selectedPath: string | null,
  showTooling: boolean,
): { layout: LayoutState | null; computing: boolean } {
  const cacheKey = graphLayoutKey(fileGraph, selectedPath, showTooling);
  const [layout, setLayout] = useState<LayoutState | null>(() => layoutCache.get(cacheKey) ?? null);
  const [computing, setComputing] = useState(!layoutCache.has(cacheKey));

  useEffect(() => {
    let cancelled = false;
    const cached = layoutCache.get(cacheKey);
    if (cached) {
      setLayout(cached);
      setComputing(false);
      return;
    }

    setComputing(true);

    void (async () => {
      const file = await layoutFileGraph(fileGraph, { showTooling });
      let classLayer: ClassLayoutResult | null = null;

      if (selectedPath && classGraph.nodes.length > 0 && file.positions.has(selectedPath)) {
        const anchor = file.positions.get(selectedPath) ?? { x: 0, y: 0 };
        classLayer = await layoutClassGraph(classGraph, anchor);
      }

      if (cancelled) return;

      const next: LayoutState = { file, classLayer };
      layoutCache.set(cacheKey, next);
      if (layoutCache.size > 12) {
        const first = layoutCache.keys().next().value;
        if (first) layoutCache.delete(first);
      }
      setLayout(next);
      setComputing(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [cacheKey, classGraph, fileGraph, selectedPath, showTooling]);

  return { layout, computing };
}