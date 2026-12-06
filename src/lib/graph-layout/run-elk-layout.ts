import ELK, { type ElkExtendedEdge, type ElkNode } from "elkjs/lib/elk.bundled.js";

import type { ClassGraph, FileGraph } from "@shared/types";

import { flowRoleLayer, folderClusterKey, inferFileFlowRole } from "./file-role";

export const FILE_NODE_WIDTH = 188;
export const FILE_NODE_HEIGHT = 68;
export const CLASS_NODE_WIDTH = 200;
export const CLASS_NODE_HEIGHT = 64;

const elk = new ELK();

const ROOT_LAYOUT_OPTIONS: Record<string, string> = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.spacing.nodeNode": "28",
  "elk.padding": "[top=48,left=24,bottom=24,right=24]",
  "org.eclipse.elk.layered.spacing.nodeNodeBetweenLayers": "72",
  "org.eclipse.elk.layered.spacing.edgeNodeBetweenLayers": "36",
  "org.eclipse.elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
  "org.eclipse.elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
  "org.eclipse.elk.layered.wrapping.strategy": "OFF",
  "org.eclipse.elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
  "org.eclipse.elk.hierarchyHandling": "INCLUDE_CHILDREN",
};

const CLUSTER_LAYOUT_OPTIONS: Record<string, string> = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.spacing.nodeNode": "22",
  "elk.padding": "[top=28,left=16,bottom=16,right=16]",
  "org.eclipse.elk.layered.spacing.nodeNodeBetweenLayers": "48",
};

export type LayoutPoint = { x: number; y: number };

export type FileLayoutResult = {
  positions: Map<string, LayoutPoint>;
  clusterBounds: Map<string, { x: number; y: number; width: number; height: number; label: string }>;
};

export type ClassLayoutResult = {
  positions: Map<string, LayoutPoint>;
};

function layerConstraintForRole(path: string, category?: string): string | undefined {
  const role = inferFileFlowRole(path, category);
  if (role === "entry") return "FIRST";
  if (role === "data") return "LAST";
  return undefined;
}

export async function layoutFileGraph(graph: FileGraph): Promise<FileLayoutResult> {
  const clusterChildren = new Map<string, ElkNode[]>();

  for (const node of graph.nodes) {
    const clusterKey = folderClusterKey(node.path);
    const elkChild: ElkNode = {
      id: node.id,
      width: FILE_NODE_WIDTH,
      height: FILE_NODE_HEIGHT,
      layoutOptions: {
        "org.eclipse.elk.layered.priority": String(100 - flowRoleLayer(inferFileFlowRole(node.path, node.category))),
        ...(layerConstraintForRole(node.path, node.category)
          ? {
              "org.eclipse.elk.layered.layering.layerConstraint": layerConstraintForRole(
                node.path,
                node.category,
              )!,
            }
          : {}),
      },
    };
    const list = clusterChildren.get(clusterKey) ?? [];
    list.push(elkChild);
    clusterChildren.set(clusterKey, list);
  }

  const elkClusters: ElkNode[] = [...clusterChildren.entries()].map(([key, children]) => ({
    id: `cluster:${key}`,
    layoutOptions: { ...CLUSTER_LAYOUT_OPTIONS },
    children,
  }));

  const elkEdges: ElkExtendedEdge[] = graph.edges.map((e) => ({
    id: e.id,
    sources: [e.source],
    targets: [e.target],
  }));

  const laidOut = await elk.layout({
    id: "file-root",
    layoutOptions: ROOT_LAYOUT_OPTIONS,
    children: elkClusters,
    edges: elkEdges,
  });

  const positions = new Map<string, LayoutPoint>();
  const clusterBounds = new Map<
    string,
    { x: number; y: number; width: number; height: number; label: string }
  >();

  for (const cluster of laidOut.children ?? []) {
    const key = cluster.id.replace(/^cluster:/, "");
    clusterBounds.set(cluster.id, {
      x: cluster.x ?? 0,
      y: cluster.y ?? 0,
      width: cluster.width ?? 0,
      height: cluster.height ?? 0,
      label: key,
    });
    for (const child of cluster.children ?? []) {
      positions.set(child.id, {
        x: (cluster.x ?? 0) + (child.x ?? 0),
        y: (cluster.y ?? 0) + (child.y ?? 0),
      });
    }
  }

  return { positions, clusterBounds };
}

export async function layoutClassGraph(
  graph: ClassGraph,
  anchor: LayoutPoint,
): Promise<ClassLayoutResult> {
  if (graph.nodes.length === 0) {
    return { positions: new Map() };
  }

  const children: ElkNode[] = graph.nodes.map((n) => ({
    id: n.id,
    width: CLASS_NODE_WIDTH,
    height: CLASS_NODE_HEIGHT,
  }));

  const edges: ElkExtendedEdge[] = graph.edges.map((e) => ({
    id: e.id,
    sources: [e.source],
    targets: [e.target],
  }));

  const laidOut = await elk.layout({
    id: "class-root",
    layoutOptions: {
      ...ROOT_LAYOUT_OPTIONS,
      "elk.direction": "RIGHT",
      "elk.spacing.nodeNode": "32",
      "org.eclipse.elk.layered.spacing.nodeNodeBetweenLayers": "56",
      "elk.padding": "[top=32,left=16,bottom=16,right=16]",
    },
    children,
    edges,
  });

  const positions = new Map<string, LayoutPoint>();
  const offsetX = anchor.x;
  const offsetY = anchor.y + FILE_NODE_HEIGHT + 96;

  for (const child of laidOut.children ?? []) {
    positions.set(`class-${child.id}`, {
      x: offsetX + (child.x ?? 0),
      y: offsetY + (child.y ?? 0),
    });
  }

  return { positions };
}

export function graphLayoutKey(fileGraph: FileGraph, selectedPath: string | null): string {
  const nodeIds = fileGraph.nodes.map((n) => n.id).join("\0");
  const edgeIds = fileGraph.edges.map((e) => e.id).join("\0");
  return `${nodeIds}|${edgeIds}|${selectedPath ?? ""}`;
}