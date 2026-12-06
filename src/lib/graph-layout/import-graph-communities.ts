/** Deterministic small-group detection on the import graph (weighted, label propagation). */

export type WeightedPair = { source: string; target: string; weight: number };

export const TARGET_CLUSTER_MIN = 3;
export const TARGET_CLUSTER_MAX = 8;

export function pairsToWeightedEdges(
  pairs: { source: string; target: string }[],
): WeightedPair[] {
  const acc = new Map<string, WeightedPair>();

  for (const { source, target } of pairs) {
    if (source === target) continue;
    const [a, b] = source < target ? [source, target] : [target, source];
    const key = `${a}|${b}`;
    const row = acc.get(key) ?? { source: a, target: b, weight: 0 };
    row.weight += 1;
    acc.set(key, row);
  }

  // Boost mutual / bidirectional import pairs.
  const directed = new Set(pairs.map((p) => `${p.source}->${p.target}`));
  for (const row of acc.values()) {
    if (directed.has(`${row.source}->${row.target}`) && directed.has(`${row.target}->${row.source}`)) {
      row.weight += 1.5;
    }
  }

  return [...acc.values()].sort(
    (x, y) => x.source.localeCompare(y.source) || x.target.localeCompare(y.target),
  );
}

function buildAdjacency(
  nodeIds: string[],
  weighted: WeightedPair[],
): Map<string, Map<string, number>> {
  const adj = new Map<string, Map<string, number>>();
  for (const id of nodeIds) adj.set(id, new Map());
  for (const { source, target, weight } of weighted) {
    if (!adj.has(source) || !adj.has(target)) continue;
    const fwd = adj.get(source)!;
    fwd.set(target, (fwd.get(target) ?? 0) + weight);
    const back = adj.get(target)!;
    back.set(source, (back.get(source) ?? 0) + weight);
  }
  return adj;
}

function labelPropagation(
  nodeIds: string[],
  adj: Map<string, Map<string, number>>,
  seedLabels?: Map<string, string>,
): Map<string, string> {
  const memberSet = new Set(nodeIds);
  const labels = new Map<string, string>();
  for (const id of [...nodeIds].sort()) {
    labels.set(id, seedLabels?.get(id) ?? `n:${id}`);
  }

  for (let iter = 0; iter < 24; iter++) {
    let changed = false;
    for (const id of [...nodeIds].sort()) {
      const neighbors = adj.get(id);
      if (!neighbors || neighbors.size === 0) continue;

      const tally = new Map<string, number>();
      for (const [nb, w] of neighbors.entries()) {
        if (!memberSet.has(nb)) continue;
        const lab = labels.get(nb);
        if (!lab) continue;
        tally.set(lab, (tally.get(lab) ?? 0) + w);
      }

      let bestLabel = labels.get(id)!;
      let bestScore = -1;
      for (const [lab, score] of [...tally.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        if (score > bestScore || (score === bestScore && lab.localeCompare(bestLabel) < 0)) {
          bestScore = score;
          bestLabel = lab;
        }
      }
      if (bestLabel !== labels.get(id)) {
        labels.set(id, bestLabel);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return labels;
}

function groupsFromLabels(labels: Map<string, string>): Map<string, string[]> {
  const by = new Map<string, string[]>();
  for (const [id, lab] of labels.entries()) {
    const list = by.get(lab) ?? [];
    list.push(id);
    by.set(lab, list);
  }
  for (const list of by.values()) list.sort();
  return by;
}

function folderSeedLabel(path: string): string {
  const parts = path.split("/");
  if (parts.length >= 2) return `dir:${parts.slice(0, -1).join("/")}`;
  return `dir:${parts[0] ?? path}`;
}

function adjacencyForMembers(
  members: string[],
  adj: Map<string, Map<string, number>>,
): Map<string, Map<string, number>> {
  const set = new Set(members);
  const local = new Map<string, Map<string, number>>();
  for (const id of members) {
    const row = new Map<string, number>();
    for (const [nb, w] of adj.get(id)?.entries() ?? []) {
      if (set.has(nb)) row.set(nb, w);
    }
    local.set(id, row);
  }
  return local;
}

function splitOversizedGroup(members: string[], adj: Map<string, Map<string, number>>): string[][] {
  if (members.length <= TARGET_CLUSTER_MAX) return [members];

  const localAdj = adjacencyForMembers(members, adj);
  const seeds = new Map<string, string>();
  for (const m of members) seeds.set(m, folderSeedLabel(m));
  const sub = labelPropagation(members, localAdj, seeds);
  const parts = [...groupsFromLabels(sub).values()].sort((a, b) => a[0]!.localeCompare(b[0]!));

  if (parts.length <= 1) {
    // Deterministic chunk by sorted path.
    const chunks: string[][] = [];
    const sorted = [...members].sort();
    for (let i = 0; i < sorted.length; i += TARGET_CLUSTER_MAX) {
      chunks.push(sorted.slice(i, i + TARGET_CLUSTER_MAX));
    }
    return chunks;
  }

  const out: string[][] = [];
  for (const part of parts) {
    out.push(...splitOversizedGroup(part, adj));
  }
  return out;
}

function mergeUndersizedGroups(
  groups: string[][],
  adj: Map<string, Map<string, number>>,
): string[][] {
  const list = groups.map((g) => [...g]);
  let moved = true;

  while (moved) {
    moved = false;
    for (let i = 0; i < list.length; i++) {
      const g = list[i]!;
      if (g.length === 0) continue;
      if (g.length >= TARGET_CLUSTER_MIN) continue;

      let bestJ = -1;
      let bestW = -1;
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const h = list[j]!;
        if (h.length === 0) continue;
        if (h.length + g.length > TARGET_CLUSTER_MAX) continue;
        let w = 0;
        for (const a of g) {
          const nbrs = adj.get(a);
          if (!nbrs) continue;
          for (const b of h) w += nbrs.get(b) ?? 0;
        }
        if (w > bestW || (w === bestW && j < bestJ)) {
          bestW = w;
          bestJ = j;
        }
      }

      if (bestJ >= 0 && bestW > 0) {
        list[bestJ] = [...list[bestJ]!, ...g].sort();
        list[i] = [];
        moved = true;
      }
    }
  }

  return list.filter((g) => g.length > 0).sort((a, b) => a[0]!.localeCompare(b[0]!));
}

function connectedParts(
  memberIds: string[],
  edges: WeightedPair[],
  skip?: { source: string; target: string },
): string[][] {
  const set = new Set(memberIds);
  const adj = new Map<string, string[]>();
  for (const id of memberIds) adj.set(id, []);
  for (const { source, target } of edges) {
    if (!set.has(source) || !set.has(target)) continue;
    if (skip && skip.source === source && skip.target === target) continue;
    if (skip && skip.source === target && skip.target === source) continue;
    adj.get(source)!.push(target);
    adj.get(target)!.push(source);
  }
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const start of [...memberIds].sort()) {
    if (seen.has(start)) continue;
    const comp: string[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const n = stack.pop()!;
      comp.push(n);
      for (const nb of [...(adj.get(n) ?? [])].sort()) {
        if (!seen.has(nb)) {
          seen.add(nb);
          stack.push(nb);
        }
      }
    }
    comp.sort();
    out.push(comp);
  }
  return out;
}

function tryBridgeSplit(
  members: string[],
  localEdges: WeightedPair[],
): string[][] | null {
  if (members.length < 4) return null;

  const ordered = [...localEdges].sort(
    (a, b) => a.weight - b.weight || a.source.localeCompare(b.source),
  );

  for (const cut of ordered) {
    const parts = connectedParts(members, localEdges, cut);
    if (parts.length < 2) continue;
    if (parts.every((p) => p.length >= 2 && p.length <= TARGET_CLUSTER_MAX)) return parts;
    const refined: string[][] = [];
    for (const part of parts) {
      const subEdges = localEdges.filter(
        (e) => new Set(part).has(e.source) && new Set(part).has(e.target),
      );
      refined.push(...(tryBridgeSplit(part, subEdges) ?? [part]));
    }
    return refined;
  }
  return null;
}

function folderFallbackGroups(nodeIds: string[]): string[][] {
  const byDir = new Map<string, string[]>();
  for (const id of nodeIds) {
    const key = folderSeedLabel(id);
    const list = byDir.get(key) ?? [];
    list.push(id);
    byDir.set(key, list);
  }
  const out: string[][] = [];
  for (const members of [...byDir.values()].sort((a, b) => a[0]!.localeCompare(b[0]!))) {
    const sorted = [...members].sort();
    for (let i = 0; i < sorted.length; i += TARGET_CLUSTER_MAX) {
      out.push(sorted.slice(i, i + TARGET_CLUSTER_MAX));
    }
  }
  return out;
}

/**
 * Split a connected component into small islands (target 3–8 files) using weighted label propagation.
 */
export function detectImportCommunities(
  componentMembers: string[],
  weighted: WeightedPair[],
): string[][] {
  const memberSet = new Set(componentMembers);
  const localEdges = weighted.filter(
    (e) => memberSet.has(e.source) && memberSet.has(e.target),
  );

  if (componentMembers.length === 0) return [];
  if (componentMembers.length === 1) return [[componentMembers[0]!]];
  if (localEdges.length === 0) {
    return folderFallbackGroups(componentMembers);
  }

  const adj = buildAdjacency(componentMembers, localEdges);
  const labels = labelPropagation(componentMembers, adj);
  const groups = [...groupsFromLabels(labels).values()];

  let split: string[][] = [];
  if (groups.length === 1 && componentMembers.length >= 4) {
    const bridged = tryBridgeSplit(componentMembers, localEdges);
    if (bridged) {
      split = bridged;
    }
  }

  if (split.length === 0) {
    for (const g of groups) {
      split.push(...splitOversizedGroup(g, adj));
    }
    split = mergeUndersizedGroups(split, adj);
  }

  // Singletons with no internal edges stay as 1-file islands; merge tiny dirs-only groups.
  return split.length > 0 ? split : folderFallbackGroups(componentMembers);
}

export type ClusterAffinity = { a: string; b: string; weight: number };

export function crossClusterWeights(
  clusterKeys: string[],
  nodeClusterKey: Map<string, string>,
  weighted: WeightedPair[],
): ClusterAffinity[] {
  const acc = new Map<string, number>();
  const keyOf = (c: string, d: string) => (c < d ? `${c}|${d}` : `${d}|${c}`);

  for (const { source, target, weight } of weighted) {
    const cs = nodeClusterKey.get(source);
    const ct = nodeClusterKey.get(target);
    if (!cs || !ct || cs === ct) continue;
    const k = keyOf(cs, ct);
    acc.set(k, (acc.get(k) ?? 0) + weight);
  }

  const out: ClusterAffinity[] = [];
  for (const [k, w] of acc.entries()) {
    const [a, b] = k.split("|") as [string, string];
    if (clusterKeys.includes(a) && clusterKeys.includes(b)) {
      out.push({ a, b, weight: w });
    }
  }
  return out.sort((x, y) => y.weight - x.weight || x.a.localeCompare(y.a));
}

export type GridCell = { col: number; row: number };

/** Place clusters so heavily linked groups sit adjacent on the grid. */
export function packClustersOnGrid(
  clusterKeys: string[],
  affinities: ClusterAffinity[],
  clusterSize: Map<string, number>,
): Map<string, GridCell> {
  const placement = new Map<string, GridCell>();
  if (clusterKeys.length === 0) return placement;

  const weightBetween = (a: string, b: string) => {
    const row = affinities.find(
      (x) => (x.a === a && x.b === b) || (x.a === b && x.b === a),
    );
    return row?.weight ?? 0;
  };

  const sorted = [...clusterKeys].sort((a, b) => {
    const sa = clusterSize.get(a) ?? 0;
    const sb = clusterSize.get(b) ?? 0;
    if (sb !== sa) return sb - sa;
    return a.localeCompare(b);
  });

  const start = sorted[0]!;
  placement.set(start, { col: 0, row: 0 });
  const unplaced = new Set(sorted.slice(1));

  while (unplaced.size > 0) {
    let pick: string | null = null;
    let pickScore = -1;
    let anchor: string | null = null;

    for (const c of unplaced) {
      for (const placed of placement.keys()) {
        const w = weightBetween(c, placed);
        if (w > pickScore || (w === pickScore && (pick ?? "zz") > c)) {
          pickScore = w;
          pick = c;
          anchor = placed;
        }
      }
    }

    if (!pick) {
      pick = [...unplaced].sort()[0]!;
      anchor = [...placement.keys()].sort()[0]!;
    }

    const anchorCell = placement.get(anchor!)!;
    const candidates = [
      { col: anchorCell.col + 1, row: anchorCell.row },
      { col: anchorCell.col - 1, row: anchorCell.row },
      { col: anchorCell.col, row: anchorCell.row + 1 },
      { col: anchorCell.col, row: anchorCell.row - 1 },
    ];

    const occupied = new Set([...placement.values()].map((c) => `${c.col},${c.row}`));
    let cell = candidates.find((c) => !occupied.has(`${c.col},${c.row}`));
    if (!cell) {
      let col = 0;
      const row = Math.max(...[...placement.values()].map((c) => c.row)) + 1;
      while (occupied.has(`${col},${row}`)) col += 1;
      cell = { col, row };
    }

    placement.set(pick, cell);
    unplaced.delete(pick);
  }

  return placement;
}