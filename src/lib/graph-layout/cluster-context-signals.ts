import { inferFileFlowRole } from "./file-role";

export type FileClusterContext = {
  path: string;
  category?: string;
  summary?: string;
};

/** Min blended context score to treat files as one connected component. */
export const CONTEXT_COMPONENT_THRESHOLD = 0.72;

export function parentDirectory(path: string): string {
  const i = path.lastIndexOf("/");
  return i >= 0 ? path.slice(0, i) : "";
}

const SUMMARY_FEATURE_WORDS = [
  "sync",
  "stopwatch",
  "auth",
  "collaborat",
  "redis",
  "clerk",
  "toast",
  "socket",
] as const;

/** Feature stems from filenames: sync-*, useStopwatch*, *-auth*, etc. */
export function nameContextStems(path: string): string[] {
  const base =
    path
      .split("/")
      .pop()
      ?.replace(/\.(tsx?|jsx?|mjs|cjs)$/, "") ?? "";
  const lower = base.toLowerCase();
  const stems = new Set<string>();

  if (lower.startsWith("sync") || lower.includes("sync")) stems.add("feat:sync");
  if (lower.includes("stopwatch")) stems.add("feat:stopwatch");
  if (lower.includes("auth")) stems.add("feat:auth");

  const useMatch = /^use([A-Z][a-zA-Z0-9]*)/.exec(base);
  if (useMatch?.[1]) stems.add(`hook:${useMatch[1].toLowerCase()}`);

  for (const seg of lower.split(/[-_.]/)) {
    if (seg.length >= 4 && !/^(tsx|jsx|ts|js|use)$/.test(seg)) {
      stems.add(`seg:${seg}`);
    }
  }

  return [...stems].sort();
}

export function summaryContextKey(ctx: FileClusterContext): string | null {
  const text = `${ctx.summary ?? ""} ${ctx.category ?? ""}`.toLowerCase();
  for (const word of SUMMARY_FEATURE_WORDS) {
    if (text.includes(word)) return `sum:${word}`;
  }
  return null;
}

export function flowRoleKey(ctx: FileClusterContext): string {
  return `role:${inferFileFlowRole(ctx.path, ctx.category)}`;
}

export function contextAffinityWeight(a: FileClusterContext, b: FileClusterContext): number {
  let w = 0;

  const dirA = parentDirectory(a.path);
  const dirB = parentDirectory(b.path);
  if (dirA.length > 0 && dirA === dirB) w += 0.85;

  const stemsA = nameContextStems(a.path);
  const stemsB = new Set(nameContextStems(b.path));
  for (const stem of stemsA) {
    if (!stemsB.has(stem)) continue;
    if (stem.startsWith("feat:") || stem.startsWith("hook:")) w += 1.05;
    else if (stem.startsWith("seg:")) w += 0.35;
  }

  const sumA = summaryContextKey(a);
  const sumB = summaryContextKey(b);
  if (sumA && sumA === sumB) w += 0.95;

  if (flowRoleKey(a) === flowRoleKey(b)) {
    const role = inferFileFlowRole(a.path, a.category);
    if (role !== "other") w += 0.4;
  }

  return w;
}

import type { WeightedPair } from "./import-graph-communities";

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** Merge import weights with same-context affinity for community detection. */
export function blendContextWithImportWeights(
  importWeighted: WeightedPair[],
  memberIds: string[],
  meta: Map<string, FileClusterContext>,
): WeightedPair[] {
  const merged = new Map<string, WeightedPair>();

  const add = (source: string, target: string, delta: number) => {
    if (source === target || delta <= 0) return;
    const [a, b] = source < target ? [source, target] : [target, source];
    const key = edgeKey(a, b);
    const row = merged.get(key) ?? { source: a, target: b, weight: 0 };
    row.weight += delta;
    merged.set(key, row);
  };

  for (const e of importWeighted) {
    add(e.source, e.target, e.weight);
  }

  const ids = [...memberIds].sort();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const ca = meta.get(ids[i]!);
      const cb = meta.get(ids[j]!);
      if (!ca || !cb) continue;
      add(ids[i]!, ids[j]!, contextAffinityWeight(ca, cb));
    }
  }

  return [...merged.values()].sort(
    (x, y) => x.source.localeCompare(y.source) || x.target.localeCompare(y.target),
  );
}

export function pairsWithContextConnectivity(
  nodeIds: string[],
  importPairs: { source: string; target: string }[],
  meta: Map<string, FileClusterContext>,
): { source: string; target: string }[] {
  const set = new Set(nodeIds);
  const out = importPairs.filter((p) => set.has(p.source) && set.has(p.target));
  const seen = new Set(out.map((p) => edgeKey(p.source, p.target)));

  const ids = [...nodeIds].sort();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const ca = meta.get(ids[i]!);
      const cb = meta.get(ids[j]!);
      if (!ca || !cb) continue;
      if (contextAffinityWeight(ca, cb) < CONTEXT_COMPONENT_THRESHOLD) continue;
      const key = edgeKey(ids[i]!, ids[j]!);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ source: ids[i]!, target: ids[j]! });
    }
  }

  return out;
}

export function metaMapFromNodes(
  nodes: { id: string; path: string; category?: string; summary?: string }[],
): Map<string, FileClusterContext> {
  const map = new Map<string, FileClusterContext>();
  for (const n of nodes) {
    map.set(n.id, {
      path: n.path,
      category: n.category,
      summary: n.summary,
    });
  }
  return map;
}