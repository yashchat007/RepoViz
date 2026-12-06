import type { FileGraphEdge } from "@shared/types";

export type RoutedFileEdge = FileGraphEdge & {
  sourceHandle: string;
  targetHandle: string;
  curvatureIndex: number;
  parallelCount: number;
};

function bucket(edges: FileGraphEdge[]): Map<string, FileGraphEdge[]> {
  const map = new Map<string, FileGraphEdge[]>();
  for (const e of edges) {
    const list = map.get(e.source) ?? [];
    list.push(e);
    map.set(e.source, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.id.localeCompare(b.id));
  }
  return map;
}

function bucketTarget(edges: FileGraphEdge[]): Map<string, FileGraphEdge[]> {
  const map = new Map<string, FileGraphEdge[]>();
  for (const e of edges) {
    const list = map.get(e.target) ?? [];
    list.push(e);
    map.set(e.target, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.id.localeCompare(b.id));
  }
  return map;
}

/** Assign vertical offsets on L/R handles so parallel edges don't stack. */
export function routeFileEdges(edges: FileGraphEdge[]): RoutedFileEdge[] {
  const bySource = bucket(edges);
  const byTarget = bucketTarget(edges);

  return edges.map((e) => {
    const srcList = bySource.get(e.source) ?? [e];
    const tgtList = byTarget.get(e.target) ?? [e];
    const srcSlot = srcList.indexOf(e);
    const tgtSlot = tgtList.indexOf(e);
    const parallelCount = Math.max(srcList.length, tgtList.length);

    return {
      ...e,
      sourceHandle: `out-${srcSlot}`,
      targetHandle: `in-${tgtSlot}`,
      curvatureIndex: srcSlot,
      parallelCount,
    };
  });
}

export function handleOffsetPercent(slot: number, total: number): string {
  if (total <= 1) return "50%";
  const pct = ((slot + 1) / (total + 1)) * 100;
  return `${pct}%`;
}

export function maxHandlesForNode(
  nodeId: string,
  routed: RoutedFileEdge[],
): { out: number; in: number } {
  let out = 1;
  let inn = 1;
  for (const e of routed) {
    if (e.source === nodeId) {
      const slot = Number(e.sourceHandle.replace("out-", "")) + 1;
      out = Math.max(out, slot);
    }
    if (e.target === nodeId) {
      const slot = Number(e.targetHandle.replace("in-", "")) + 1;
      inn = Math.max(inn, slot);
    }
  }
  return { out, in: inn };
}