import type { ClassGraph, FileGraph, FileGraphNode } from "@shared/types";

import { filterFileGraphForView } from "./file-visibility";
import {
  FILE_NODE_HEIGHT,
  FILE_NODE_WIDTH,
  layoutFileGraphConnectionDriven,
  type FileLayoutResult,
  type LayoutPoint,
} from "./connection-driven-layout";

export {
  FILE_NODE_WIDTH,
  FILE_NODE_HEIGHT,
  type LayoutPoint,
  type FileLayoutResult,
};

export type ClassLayoutResult = {
  positions: Map<string, LayoutPoint>;
};

export const CLASS_NODE_WIDTH = 248;
export const CLASS_NODE_HEIGHT = 92;

const CLUSTER_PAD = 20;
const LABEL_TOP = 18;
const NODE_GAP = 26;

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

export async function layoutFileGraph(
  graph: FileGraph,
  options?: { showTooling?: boolean },
): Promise<FileLayoutResult> {
  const showTooling = options?.showTooling ?? false;
  const { nodes } = filterFileGraphForView(graph, showTooling);
  return layoutFileGraphConnectionDriven(graph, nodes);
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
  return `${nodeIds}|${edgeIds}|${selectedPath ?? ""}|tooling:${showTooling ? 1 : 0}|layout:v5b`;
}