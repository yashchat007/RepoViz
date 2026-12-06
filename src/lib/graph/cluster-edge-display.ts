import type { FileGraphEdge } from "@shared/types";

import type { RoutedFileEdge } from "@/lib/graph/assign-edge-handles";

export type ClusterBundleEdge = {
  id: string;
  source: string;
  target: string;
  count: number;
  sourceCluster: string;
  targetCluster: string;
};

function longestCommonDir(paths: string[]): string {
  if (paths.length === 0) return "";
  const split = paths.map((p) => p.split("/"));
  const minLen = Math.min(...split.map((s) => s.length));
  const parts: string[] = [];
  for (let i = 0; i < minLen - 1; i++) {
    const seg = split[0]![i];
    if (split.every((s) => s[i] === seg)) parts.push(seg);
    else break;
  }
  return parts.join("/");
}

export function clusterLabelForPaths(members: string[]): string {
  const text = members.join("\n").toLowerCase();
  if (/(^|\/)shared\/sync|sync-/.test(text)) return "sync";
  if (/(^|\/)stopwatch|stop-watch/.test(text)) return "stopwatch";
  if (/(^|\/)src\/hooks|\/hooks\//.test(text)) return "hooks";
  if (/(^|\/)components\//.test(text)) return "ui";
  if (/(^|\/)server\//.test(text)) return "server";
  if (/(^|\/)api\//.test(text)) return "api";

  const lcp = longestCommonDir(members);
  if (lcp) {
    const leaf = lcp.split("/").pop() ?? lcp;
    if (leaf && leaf.length < 24) return leaf.toLowerCase();
  }

  const dirCounts = new Map<string, number>();
  for (const p of members) {
    const dir = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : p;
    dirCounts.set(dir, (dirCounts.get(dir) ?? 0) + 1);
  }
  const topDir = [...dirCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  if (topDir && topDir[1] >= 2) {
    const leaf = topDir[0].split("/").pop() ?? topDir[0];
    return leaf.toLowerCase();
  }

  const segCounts = new Map<string, number>();
  for (const p of members) {
    const seg = p.split("/")[0] ?? "files";
    segCounts.set(seg, (segCounts.get(seg) ?? 0) + 1);
  }
  const top = [...segCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  return top?.[0] ?? "module group";
}

export function buildCrossClusterBundles(
  edges: FileGraphEdge[],
  nodeClusterKey: Map<string, string>,
  hubByCluster: Map<string, string>,
): ClusterBundleEdge[] {
  const pairCounts = new Map<string, { count: number; a: string; b: string }>();

  for (const e of edges) {
    const cs = nodeClusterKey.get(e.source);
    const ct = nodeClusterKey.get(e.target);
    if (!cs || !ct || cs === ct) continue;
    const [a, b] = cs < ct ? [cs, ct] : [ct, cs];
    const key = `${a}|${b}`;
    const row = pairCounts.get(key) ?? { count: 0, a, b };
    row.count += 1;
    pairCounts.set(key, row);
  }

  const bundles: ClusterBundleEdge[] = [];
  for (const [key, row] of pairCounts.entries()) {
    const source = hubByCluster.get(row.a);
    const target = hubByCluster.get(row.b);
    if (!source || !target) continue;
    bundles.push({
      id: `bundle:${key}`,
      source,
      target,
      count: row.count,
      sourceCluster: row.a,
      targetCluster: row.b,
    });
  }

  return bundles.sort((a, b) => a.id.localeCompare(b.id));
}

export function filterIntraClusterEdges(
  edges: RoutedFileEdge[],
  nodeClusterKey: Map<string, string>,
): RoutedFileEdge[] {
  return edges.filter((e) => nodeClusterKey.get(e.source) === nodeClusterKey.get(e.target));
}