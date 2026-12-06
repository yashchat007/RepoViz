import type { FileGraph, FileGraphEdge, FileGraphNode } from "@shared/types";

import {
  buildCrossClusterBundles,
  clusterLabelForPaths,
  type ClusterBundleEdge,
} from "@/lib/graph/cluster-edge-display";

import { FILE_NODE_HEIGHT, FILE_NODE_WIDTH } from "./file-node-chrome";

export { FILE_NODE_HEIGHT, FILE_NODE_WIDTH };

export type LayoutPoint = { x: number; y: number };

export type FileLayoutResult = {
  positions: Map<string, LayoutPoint>;
  clusterBounds: Map<
    string,
    { x: number; y: number; width: number; height: number; label: string }
  >;
  fitNodeIds: string[];
  nodeClusterKey: Map<string, string>;
  hubByCluster: Map<string, string>;
  bundleEdges: ClusterBundleEdge[];
};

const MIN_NODE_GAP_X = 48;
const MIN_NODE_GAP_Y = 44;
const COMPONENT_GAP = 140;
const TARGET_ASPECT = 1.35;

type Pair = { source: string; target: string };

function layoutEdgesForClustering(edges: FileGraphEdge[]): Pair[] {
  return edges
    .filter((e) => e.verb === "imports" || e.verb === "fetches")
    .map((e) => ({ source: e.source, target: e.target }));
}

function connectedComponents(nodeIds: string[], pairs: Pair[]): string[][] {
  const adj = new Map<string, string[]>();
  for (const id of nodeIds) adj.set(id, []);
  for (const { source, target } of pairs) {
    adj.get(source)?.push(target);
    adj.get(target)?.push(source);
  }

  const seen = new Set<string>();
  const components: string[][] = [];

  for (const start of [...nodeIds].sort()) {
    if (seen.has(start)) continue;
    const comp: string[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const n = stack.pop()!;
      comp.push(n);
      const neighbors = [...(adj.get(n) ?? [])].sort();
      for (const nb of neighbors) {
        if (!seen.has(nb)) {
          seen.add(nb);
          stack.push(nb);
        }
      }
    }
    comp.sort();
    components.push(comp);
  }

  return components.sort((a, b) => a[0]!.localeCompare(b[0]!));
}

function hubForComponent(members: string[], pairs: Pair[]): string {
  const set = new Set(members);
  const out = new Map<string, number>();
  const inn = new Map<string, number>();
  for (const id of members) {
    out.set(id, 0);
    inn.set(id, 0);
  }
  for (const { source, target } of pairs) {
    if (!set.has(source) || !set.has(target)) continue;
    out.set(source, (out.get(source) ?? 0) + 1);
    inn.set(target, (inn.get(target) ?? 0) + 1);
  }
  return [...members].sort((a, b) => {
    const scoreA = (out.get(a) ?? 0) + (inn.get(a) ?? 0);
    const scoreB = (out.get(b) ?? 0) + (inn.get(b) ?? 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.localeCompare(b);
  })[0]!;
}

function bfsDepth(
  hub: string,
  members: string[],
  pairs: Pair[],
): Map<string, number> {
  const memberSet = new Set(members);
  const depth = new Map<string, number>();
  depth.set(hub, 0);
  const queue = [hub];
  while (queue.length) {
    const n = queue.shift()!;
    const d = depth.get(n) ?? 0;
    for (const { source, target } of pairs) {
      let nb: string | null = null;
      if (source === n && memberSet.has(target)) nb = target;
      else if (target === n && memberSet.has(source)) nb = source;
      if (nb && !depth.has(nb)) {
        depth.set(nb, d + 1);
        queue.push(nb);
      }
    }
  }
  for (const m of members) {
    if (!depth.has(m)) depth.set(m, 999);
  }
  return depth;
}

function deOverlap(positions: Map<string, LayoutPoint>, ids: string[]): void {
  const minW = FILE_NODE_WIDTH + MIN_NODE_GAP_X;
  const minH = FILE_NODE_HEIGHT + MIN_NODE_GAP_Y;
  for (let iter = 0; iter < 48; iter++) {
    let moved = false;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = positions.get(ids[i]!);
        const b = positions.get(ids[j]!);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.01) {
          positions.set(ids[i]!, { x: a.x - 2, y: a.y });
          moved = true;
          continue;
        }
        const overlapX = minW - Math.abs(dx);
        const overlapY = minH - Math.abs(dy);
        if (overlapX > 0 && overlapY > 0) {
          const push = Math.min(overlapX, overlapY) * 0.55;
          const ux = dx / dist;
          const uy = dy / dist;
          positions.set(ids[i]!, { x: a.x - ux * push * 0.5, y: a.y - uy * push * 0.5 });
          positions.set(ids[j]!, { x: b.x + ux * push * 0.5, y: b.y + uy * push * 0.5 });
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
}

function layoutComponent(
  members: string[],
  pairs: Pair[],
): { positions: Map<string, LayoutPoint>; width: number; height: number } {
  const positions = new Map<string, LayoutPoint>();
  if (members.length === 1) {
    positions.set(members[0]!, { x: 0, y: 0 });
    return { positions, width: FILE_NODE_WIDTH, height: FILE_NODE_HEIGHT };
  }

  const hub = hubForComponent(members, pairs);
  const depth = bfsDepth(hub, members, pairs);
  const byLevel = new Map<number, string[]>();
  for (const m of members) {
    const d = Math.min(depth.get(m) ?? 999, 12);
    const list = byLevel.get(d) ?? [];
    list.push(m);
    byLevel.set(d, list);
  }
  for (const list of byLevel.values()) list.sort();

  positions.set(hub, { x: 0, y: 0 });

  const ringStep = Math.max(FILE_NODE_WIDTH, FILE_NODE_HEIGHT) + 52;
  for (const [level, nodes] of [...byLevel.entries()].sort((a, b) => a[0] - b[0])) {
    if (level === 0) continue;
    const radius = ringStep * level;
    const count = nodes.length;
    for (let i = 0; i < count; i++) {
      const id = nodes[i]!;
      const angle = (2 * Math.PI * i) / count - Math.PI / 2 + level * 0.11;
      positions.set(id, {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.82,
      });
    }
  }

  deOverlap(positions, members);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const id of members) {
    const p = positions.get(id)!;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + FILE_NODE_WIDTH);
    maxY = Math.max(maxY, p.y + FILE_NODE_HEIGHT);
  }

  for (const id of members) {
    const p = positions.get(id)!;
    positions.set(id, {
      x: p.x - minX + 12,
      y: p.y - minY + 28,
    });
  }

  const width = maxX - minX + 24;
  const height = maxY - minY + 40;
  return { positions, width, height };
}

function packComponents(
  comps: { positions: Map<string, LayoutPoint>; width: number; height: number; key: string }[],
): Map<string, LayoutPoint> {
  if (comps.length === 0) return new Map();

  const n = comps.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * TARGET_ASPECT)));
  const rows = Math.ceil(n / cols);

  const colWidths = Array.from({ length: cols }, () => 0);
  const rowHeights = Array.from({ length: rows }, () => 0);

  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    colWidths[col] = Math.max(colWidths[col]!, comps[i]!.width);
    rowHeights[row] = Math.max(rowHeights[row]!, comps[i]!.height);
  }

  const colX: number[] = [];
  let x = 0;
  for (let c = 0; c < cols; c++) {
    colX.push(x);
    x += colWidths[c]! + COMPONENT_GAP;
  }
  const rowY: number[] = [];
  let y = 0;
  for (let r = 0; r < rows; r++) {
    rowY.push(y);
    y += rowHeights[r]! + COMPONENT_GAP;
  }

  const merged = new Map<string, LayoutPoint>();
  for (let i = 0; i < n; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const originX = colX[col]!;
    const originY = rowY[row]!;
    for (const [id, local] of comps[i]!.positions.entries()) {
      merged.set(id, { x: originX + local.x, y: originY + local.y });
    }
  }
  return merged;
}

/** Deterministic import-graph layout: components packed with hub-centric radial rings. */
export function layoutFileGraphConnectionDriven(
  graph: FileGraph,
  nodeList: FileGraphNode[],
): FileLayoutResult {
  const nodeIds = nodeList.map((n) => n.id);
  const pairs = layoutEdgesForClustering(graph.edges);
  const components = connectedComponents(nodeIds, pairs);

  const nodeClusterKey = new Map<string, string>();
  const hubByCluster = new Map<string, string>();

  const laidOut = components.map((members, index) => {
    const clusterKey = `cc-${index}-${members[0]}`;
    const hub = hubForComponent(members, pairs);
    hubByCluster.set(clusterKey, hub);
    for (const m of members) nodeClusterKey.set(m, clusterKey);
    const { positions, width, height } = layoutComponent(members, pairs);
    return {
      positions,
      width,
      height,
      key: clusterKey,
      label: clusterLabelForPaths(members),
    };
  });

  const positions = packComponents(laidOut);

  let globalMinX = Infinity;
  let globalMinY = Infinity;
  for (const p of positions.values()) {
    globalMinX = Math.min(globalMinX, p.x);
    globalMinY = Math.min(globalMinY, p.y);
  }
  if (Number.isFinite(globalMinX) && (globalMinX > 0 || globalMinY > 0)) {
    for (const [id, p] of positions.entries()) {
      positions.set(id, { x: p.x - globalMinX, y: p.y - globalMinY });
    }
  }

  const clusterBounds = new Map<
    string,
    { x: number; y: number; width: number; height: number; label: string }
  >();

  for (const comp of laidOut) {
    const ids = [...comp.positions.keys()].sort();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const id of ids) {
      const g = positions.get(id);
      if (!g) continue;
      minX = Math.min(minX, g.x);
      minY = Math.min(minY, g.y);
      maxX = Math.max(maxX, g.x + FILE_NODE_WIDTH);
      maxY = Math.max(maxY, g.y + FILE_NODE_HEIGHT);
    }
    if (!Number.isFinite(minX)) continue;
    const key = `cluster:${comp.key}`;
    clusterBounds.set(key, {
      x: minX - 24,
      y: minY - 36,
      width: maxX - minX + 48,
      height: maxY - minY + 52,
      label: comp.label,
    });
  }

  const bundleEdges = buildCrossClusterBundles(
    graph.edges.filter((e) => e.verb === "imports" || e.verb === "fetches"),
    nodeClusterKey,
    hubByCluster,
  );

  const mainComponent =
    components.reduce((best, cur) => (cur.length > best.length ? cur : best), components[0] ?? []) ??
    [];

  return {
    positions,
    clusterBounds,
    fitNodeIds: mainComponent.length > 0 ? [...mainComponent].sort() : nodeIds,
    nodeClusterKey,
    hubByCluster,
    bundleEdges,
  };
}