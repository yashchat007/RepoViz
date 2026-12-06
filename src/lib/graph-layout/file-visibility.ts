import type { FileGraph, FileGraphEdge, FileGraphNode } from "@shared/types";

import { inferFileFlowRole } from "./file-role";

const ROOT_CONFIG_NAMES = new Set([
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "vercel.json",
  ".gitignore",
  "README.md",
  "readme.md",
  "LICENSE",
]);

export function isToolingPath(path: string): boolean {
  const lower = path.toLowerCase().replace(/\\/g, "/");
  const base = path.split("/").pop() ?? "";

  if (/^scripts\//.test(lower)) return true;
  if (/(^|\/)__(tests|mocks)__\//.test(lower)) return true;
  if (/(^|\/)tests?\//.test(lower)) return true;
  if (/\.(test|spec)\.(tsx?|jsx?|mjs|cjs)$/.test(lower)) return true;
  if (ROOT_CONFIG_NAMES.has(base)) return true;
  if (/^\.[a-z0-9_-]+\.(json|js|cjs|mjs|yaml|yml)$/i.test(base)) return true;
  if (/oxlintrc|eslintrc|prettierrc|commitlint|stylelint/i.test(lower)) return true;
  if (/^public\//.test(lower)) return true;
  if (/^(docs?|\.github)\//.test(lower)) return true;
  if (base === "middleware.ts" && !/\/src\//.test(lower)) return false;

  const role = inferFileFlowRole(path);
  if (role === "entry" || role === "ui" || role === "hook" || role === "api") return false;
  if (/^src\//.test(lower)) return false;
  if (/^api\//.test(lower)) return false;

  if (role === "client" && !/^src\//.test(lower)) {
    return /\.(json|md|yml|yaml|toml)$/.test(lower);
  }

  return !/^src\//.test(lower) && !/^api\//.test(lower);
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