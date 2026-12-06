import { isToolingRepoPath } from "@shared/repo-paths";
import type { FileGraph, FileGraphEdge, FileGraphNode } from "@shared/types";

import { inferFileFlowRole } from "./file-role";

export function isToolingPath(path: string): boolean {
  return isToolingRepoPath(path);
}

export function flowClusterKey(path: string): string {
  if (isToolingPath(path)) return "tooling";
  const lower = path.toLowerCase();
  const role = inferFileFlowRole(path);

  if (role === "entry") return "flow:entry";
  if (role === "ui") {
    if (/(^|\/)components\//.test(lower)) return "flow:components";
    if (/(^|\/)pages?\//.test(lower)) return "flow:pages";
    return "flow:ui";
  }
  if (role === "hook") return "flow:hooks";
  if (role === "client") {
    if (/(lib|utils|services|clients)\//.test(lower)) return "flow:lib";
    return "flow:client";
  }
  if (role === "api") return "flow:api";
  if (role === "data") return "flow:data";

  if (lower.startsWith("src/")) {
    const seg = lower.split("/")[1] ?? "src";
    return `flow:src-${seg}`;
  }
  if (lower.startsWith("api/")) return "flow:api";
  return "flow:other";
}

export function clusterDisplayLabel(key: string): string {
  if (key === "tooling") return "tooling";
  return key.replace(/^flow:/, "").replace(/-/g, " ");
}

export function filterFileGraphForView(
  graph: FileGraph,
  showTooling: boolean,
): {
  nodes: FileGraphNode[];
  edges: FileGraphEdge[];
  toolingCount: number;
  visibleIds: Set<string>;
} {
  const toolingCount = graph.nodes.filter((n) => isToolingPath(n.path)).length;
  const nodes = showTooling
    ? graph.nodes
  : graph.nodes.filter((n) => !isToolingPath(n.path));
  const visibleIds = new Set(nodes.map((n) => n.id));

  const edges = graph.edges.filter(
    (e) => visibleIds.has(e.source) && visibleIds.has(e.target),
  );

  return { nodes, edges, toolingCount, visibleIds };
}