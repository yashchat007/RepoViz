import type { FileGraph } from "@shared/types";

const NODE_W = 260;
const NODE_H = 110;
const GAP_X = 80;
const GAP_Y = 48;

/** Fast grid layout for live loading graph (avoids ELK per file_ready). */
export function layoutStreamingGrid(fileGraph: FileGraph): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const cols = Math.max(3, Math.ceil(Math.sqrt(fileGraph.nodes.length)));
  const sorted = [...fileGraph.nodes].sort((a, b) => a.path.localeCompare(b.path));

  sorted.forEach((node, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    positions.set(node.id, {
      x: col * (NODE_W + GAP_X),
      y: row * (NODE_H + GAP_Y),
    });
  });

  return positions;
}