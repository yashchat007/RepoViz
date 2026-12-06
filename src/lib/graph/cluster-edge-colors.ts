/** Categorical edge colors on dark background (by source island cluster). */

const CLUSTER_STROKES = [
  "#b8e86a",
  "#6ec8ff",
  "#c4a8ff",
  "#5ddea8",
  "#e8d870",
  "#8ab4f8",
  "#f2a8d8",
  "#7ee0d6",
  "#d4c4ff",
  "#a8e0ff",
] as const;

function hashKey(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function strokeForCluster(clusterKey: string | undefined): string {
  if (!clusterKey) return CLUSTER_STROKES[0]!;
  const idx = hashKey(clusterKey) % CLUSTER_STROKES.length;
  return CLUSTER_STROKES[idx]!;
}