import ELK, { type ElkExtendedEdge, type ElkNode } from "elkjs/lib/elk.bundled.js";

import type { ClassGraph, FileGraph, FileGraphNode } from "@shared/types";

import { clusterDisplayLabel, flowClusterKey, isToolingPath } from "./file-visibility";

export const FILE_NODE_WIDTH = 188;
export const FILE_NODE_HEIGHT = 68;
export const CLASS_NODE_WIDTH = 200;
export const CLASS_NODE_HEIGHT = 64;

const elk = new ELK();

const NODE_GAP = 18;
const CLUSTER_PAD = 20;
const LABEL_TOP = 18;

const META_LAYOUT: Record<string, string> = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.spacing.nodeNode": "48",
  "elk.padding": "[top=40,left=32,bottom=32,right=32]",
  "org.eclipse.elk.layered.spacing.nodeNodeBetweenLayers": "64",
  "org.eclipse.elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
  "org.eclipse.elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
};

export type LayoutPoint = { x: number; y: number };

export type FileLayoutResult = {
  positions: Map<string, LayoutPoint>;
  clusterBounds: Map<string, { x: number; y: number; width: number; height: number; label: string }>;
  fitNodeIds: string[];
};

export type ClassLayoutResult = {
  positions: Map<string, LayoutPoint>;
};

function packClusterGrid(nodes: FileGraphNode[]): {
  local: Map<string, LayoutPoint>;
  width: number;
  height: number;
} {
  const count = nodes.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt(count * 1.5)));
  const rows = Math.ceil(count / cols);
  const local = new Map<string, LayoutPoint>();

  nodes.forEach((n, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    local.set(n.id, {
      x: CLUSTER_PAD + col * (FILE_NODE_WIDTH + NODE_GAP),
      y: CLUSTER_PAD + LABEL_TOP + row * (FILE_NODE_HEIGHT + NODE_GAP),
    });
  });

  const width =
    CLUSTER_PAD * 2 + cols * FILE_NODE_WIDTH + Math.max(0, cols - 1) * NODE_GAP;
  const height =
    CLUSTER_PAD * 2 +
    LABEL_TOP +
    rows * FILE_NODE_HEIGHT +
    Math.max(0, rows - 1) * NODE_GAP;

  return { local, width, height };
}

function clusterSortOrder(key: string): number {
  if (key === "tooling") return 1000;
  const sample = key.replace("flow:", "");
  if (sample === "entry") return 0;
  if (sample === "pages" || sample === "ui") return 1;
  if (sample === "components") return 2;
  if (sample === "hooks") return 3;
  if (sample === "client" || sample.startsWith("src-")) return 4;
  if (sample === "lib") return 5;
  if (sample === "api") return 6;
  if (sample === "data") return 7;
  return 50;
}

export async function layoutFileGraph(
  graph: FileGraph,
  options?: { showTooling?: boolean },
): Promise<FileLayoutResult> {
  const showTooling = options?.showTooling ?? false;
  const nodes = showTooling
    ? graph.nodes
    : graph.nodes.filter((n) => !isToolingPath(n.path));

  const visible = new Set(nodes.map((n) => n.id));
  const edges = graph.edges.filter(
    (e) => visible.has(e.source) && visible.has(e.target),
  );

  const clusterNodes = new Map<string, FileGraphNode[]>();
  for (const node of nodes) {
    const key = flowClusterKey(node.path);
    const list = clusterNodes.get(key) ?? [];
    list.push(node);
    clusterNodes.set(key, list);
  }

  const clusterMeta = new Map<
    string,
    { width: number; height: number; local: Map<string, LayoutPoint> }
  >();

  for (const [key, members] of clusterNodes.entries()) {
    if (key === "tooling" && !showTooling) continue;
    const sorted = [...members].sort((a, b) => a.path.localeCompare(b.path));
    clusterMeta.set(key, packClusterGrid(sorted));
  }

  const metaIds = [...clusterMeta.keys()];
  const elkChildren: ElkNode[] = metaIds.map((key) => ({
    id: `cluster:${key}`,
    width: clusterMeta.get(key)!.width,
    height: clusterMeta.get(key)!.height,
    layoutOptions: {
      "org.eclipse.elk.layered.priority": String(1000 - clusterSortOrder(key) * 10),
    },
  }));

  const clusterEdgeKeys = new Set<string>();
  const elkEdges: ElkExtendedEdge[] = [];
  for (const e of edges) {
    const sKey = flowClusterKey(
      nodes.find((n) => n.id === e.source)?.path ?? e.source,
    );
    const tKey = flowClusterKey(
      nodes.find((n) => n.id === e.target)?.path ?? e.target,
    );
    if (sKey === tKey) continue;
    const ck = `${sKey}->${tKey}`;
    if (clusterEdgeKeys.has(ck)) continue;
    clusterEdgeKeys.add(ck);
    elkEdges.push({
      id: ck,
      sources: [`cluster:${sKey}`],
      targets: [`cluster:${tKey}`],
    });
  }

  const clusterPositions = new Map<string, LayoutPoint>();

  if (elkChildren.length > 0) {
    const laidOut = await elk.layout({
      id: "clusters",
      layoutOptions: META_LAYOUT,
      children: elkChildren,
      edges: elkEdges,
    });

    for (const c of laidOut.children ?? []) {
      const key = c.id.replace(/^cluster:/, "");
      clusterPositions.set(key, { x: c.x ?? 0, y: c.y ?? 0 });
    }
  }

  if (clusterPositions.size === 0 && metaIds.length > 0) {
    let x = 0;
    for (const key of [...metaIds].sort((a, b) => clusterSortOrder(a) - clusterSortOrder(b))) {
      clusterPositions.set(key, { x, y: 0 });
      x += (clusterMeta.get(key)?.width ?? 0) + 56;
    }
  }

  const positions = new Map<string, LayoutPoint>();
  const clusterBounds = new Map<
    string,
    { x: number; y: number; width: number; height: number; label: string }
  >();

  for (const key of metaIds) {
    const meta = clusterMeta.get(key)!;
    const origin = clusterPositions.get(key) ?? { x: 0, y: 0 };
    clusterBounds.set(`cluster:${key}`, {
      x: origin.x,
      y: origin.y,
      width: meta.width,
      height: meta.height,
      label: clusterDisplayLabel(key),
    });
    for (const [id, local] of meta.local.entries()) {
      positions.set(id, {
        x: origin.x + local.x,
        y: origin.y + local.y,
      });
    }
  }

  if (!showTooling) {
    const hiddenTooling = graph.nodes.filter((n) => isToolingPath(n.path)).length;
    if (hiddenTooling > 0) {
      let minX = Infinity;
      let maxY = 0;
      for (const b of clusterBounds.values()) {
        minX = Math.min(minX, b.x);
        maxY = Math.max(maxY, b.y + b.height);
      }
      if (!Number.isFinite(minX)) minX = 0;
      clusterBounds.set("cluster:tooling-hidden", {
        x: minX,
        y: maxY + 36,
        width: 148,
        height: 40,
        label: `tooling (${hiddenTooling} hidden)`,
      });
    }
  }

  return {
    positions,
    clusterBounds,
    fitNodeIds: nodes.map((n) => n.id),
  };
}

export async function layoutClassGraph(
  graph: ClassGraph,
  anchor: LayoutPoint,
): Promise<ClassLayoutResult> {
  if (graph.nodes.length === 0) {
    return { positions: new Map() };
  }

  const packed = packClusterGrid(
    graph.nodes.map((n) => ({
      id: n.id,
      path: n.id,
      summary: "",
    })),
  );

  const positions = new Map<string, LayoutPoint>();
  for (const [id, local] of packed.local.entries()) {
    positions.set(`class-${id}`, {
      x: anchor.x + local.x,
      y: anchor.y + FILE_NODE_HEIGHT + 72 + local.y,
    });
  }

  return { positions };
}

export function graphLayoutKey(
  fileGraph: FileGraph,
  selectedPath: string | null,
  showTooling?: boolean,
): string {
  const nodeIds = fileGraph.nodes.map((n) => n.id).join("\0");
  const edgeIds = fileGraph.edges.map((e) => e.id).join("\0");
  return `${nodeIds}|${edgeIds}|${selectedPath ?? ""}|tooling:${showTooling ? 1 : 0}`;
}