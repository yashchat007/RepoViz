import type { FileGraph } from "@shared/types";

export function relationsForPath(
  path: string,
  graph: FileGraph,
): {
  outgoing: { label: string; detail: string }[];
  incoming: { label: string; detail: string }[];
} {
  const outgoing: { label: string; detail: string }[] = [];
  const incoming: { label: string; detail: string }[] = [];

  for (const e of graph.edges) {
    if (e.source === path) {
      outgoing.push({ label: e.target, detail: String(e.verb) });
    }
    if (e.target === path) {
      incoming.push({ label: e.source, detail: String(e.verb) });
    }
  }

  return { outgoing, incoming };
}