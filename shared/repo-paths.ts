/** Shared repo path heuristics (ingest ranking + graph tooling filter). */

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

export function isToolingRepoPath(path: string): boolean {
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

  if (/^src\//.test(lower)) return false;
  if (/^api\//.test(lower)) return false;

  if (/\.(md|txt|yaml|yml|toml|json|lock)$/.test(lower) && !/^src\//.test(lower)) {
    return true;
  }

  return !/^src\//.test(lower) && !/^api\//.test(lower) && !/^server\//.test(lower);
}

export function pathIngestPriority(path: string): number {
  if (isToolingRepoPath(path)) return -5_000_000;

  const lower = path.toLowerCase();
  let score = 0;

  if (/(^|\/)main\.(tsx?|jsx?)$/.test(lower)) score += 12_000;
  if (/(^|\/)app\.(tsx?|jsx?)$/.test(lower)) score += 11_000;
  if (/(^|\/)index\.(tsx?|jsx?)$/.test(lower)) score += 10_500;
  if (/(^|\/)page\.(tsx?|jsx?)$/.test(lower)) score += 10_000;

  const prefixScores: [RegExp, number][] = [
    [/^src\/app\//, 9_500],
    [/^src\/pages?\//, 9_200],
    [/^src\/components\//, 9_000],
    [/^src\/hooks?\//, 8_800],
    [/^src\/lib\//, 8_500],
    [/^src\//, 8_200],
    [/^server\//, 8_000],
    [/^api\//, 7_800],
    [/^shared\//, 6_500],
  ];

  for (const [re, pts] of prefixScores) {
    if (re.test(lower)) {
      score += pts;
      break;
    }
  }

  const depth = path.split("/").length;
  score -= depth * 8;

  return score;
}

/** Boost files many others likely import (by basename overlap in path list). */
export function pathReferenceCentrality(path: string, allPaths: string[]): number {
  const base = path.split("/").pop()?.replace(/\.(tsx?|jsx?|mjs|cjs)$/, "") ?? "";
  if (!base || base.length < 3) return 0;
  const re = new RegExp(base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  let hits = 0;
  for (const p of allPaths) {
    if (p === path) continue;
    if (re.test(p)) hits += 1;
  }
  return hits * 40;
}

export function rankRepoPaths(paths: string[]): string[] {
  const centrality = new Map<string, number>();
  for (const p of paths) {
    centrality.set(p, pathReferenceCentrality(p, paths));
  }
  return [...paths].sort((a, b) => {
    const sa = pathIngestPriority(a) + (centrality.get(a) ?? 0);
    const sb = pathIngestPriority(b) + (centrality.get(b) ?? 0);
    if (sb !== sa) return sb - sa;
    return a.localeCompare(b);
  });
}