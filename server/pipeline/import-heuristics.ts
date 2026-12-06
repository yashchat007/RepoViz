import type { GraphEdgeVerb } from "@shared/types";

import { inferFetchConnections } from "./fetch-route-edges";

export function guessImportConnections(
  sourcePath: string,
  content: string,
  repoPaths: string[],
): { targetPath: string; verb: GraphEdgeVerb }[] {
  const results: { targetPath: string; verb: GraphEdgeVerb }[] = [];
  const pathSet = new Set(repoPaths);

  const patterns = [
    /from\s+["']([^"']+)["']/g,
    /import\s+["']([^"']+)["']/g,
    /require\(\s*["']([^"']+)["']\s*\)/g,
  ];

  const resolved = new Set<string>();

  for (const re of patterns) {
    for (const match of content.matchAll(re)) {
      const spec = match[1];
      if (!spec || spec.startsWith("node:")) continue;
      const target = resolveModuleSpecifier(sourcePath, spec, pathSet);
      if (target && !resolved.has(target)) {
        resolved.add(target);
        results.push({ targetPath: target, verb: "imports" });
      }
    }
  }

  for (const fetchEdge of inferFetchConnections(sourcePath, content, repoPaths)) {
    if (!resolved.has(fetchEdge.targetPath)) {
      resolved.add(fetchEdge.targetPath);
      results.push(fetchEdge);
    }
  }

  return results.slice(0, 24);
}

/** Package specifiers that do not resolve to in-repo paths (never relative paths). */
export function listExternalModuleImports(
  sourcePath: string,
  content: string,
  repoPaths: string[],
): { specifier: string; label: string }[] {
  const pathSet = new Set(repoPaths);
  const patterns = [
    /from\s+["']([^"']+)["']/g,
    /import\s+["']([^"']+)["']/g,
    /require\(\s*["']([^"']+)["']\s*\)/g,
  ];
  const seen = new Set<string>();
  const out: { specifier: string; label: string }[] = [];

  for (const re of patterns) {
    for (const match of content.matchAll(re)) {
      const spec = match[1];
      if (!spec || spec.startsWith("node:")) continue;
      if (isRelativeOrAliasSpecifier(spec)) continue;
      if (resolveModuleSpecifier(sourcePath, spec, pathSet)) continue;
      if (seen.has(spec)) continue;
      seen.add(spec);
      out.push({ specifier: spec, label: spec });
    }
  }

  return out.slice(0, 32);
}

function isRelativeOrAliasSpecifier(spec: string): boolean {
  return spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("~/");
}

export function resolveModuleSpecifier(
  fromPath: string,
  spec: string,
  pathSet: Set<string>,
): string | null {
  if (spec.startsWith("@/")) {
    return firstExistingPath(`src/${spec.slice(2)}`, pathSet);
  }
  if (spec.startsWith("~/")) {
    return firstExistingPath(`src/${spec.slice(2)}`, pathSet);
  }
  if (spec.startsWith(".")) {
    return resolveRelativeImport(fromPath, spec, pathSet);
  }
  return null;
}

function firstExistingPath(path: string, pathSet: Set<string>): string | null {
  for (const candidate of pathCandidates(path)) {
    if (pathSet.has(candidate)) return candidate;
  }
  return null;
}

/** TypeScript ESM: `./foo.js` in source often maps to `foo.ts` / `foo.tsx` on disk. */
function pathCandidates(path: string): string[] {
  const out: string[] = [];
  const add = (p: string) => {
    if (!out.includes(p)) out.push(p);
  };

  add(path);

  if (path.endsWith(".js")) {
    const base = path.slice(0, -3);
    add(`${base}.ts`);
    add(`${base}.tsx`);
    add(`${base}.js`);
    add(`${base}/index.ts`);
    add(`${base}/index.tsx`);
    return out;
  }
  if (path.endsWith(".jsx")) {
    const base = path.slice(0, -4);
    add(`${base}.tsx`);
    add(`${base}.ts`);
    return out;
  }

  add(`${path}.ts`);
  add(`${path}.tsx`);
  add(`${path}.js`);
  add(`${path}/index.ts`);
  add(`${path}/index.tsx`);
  return out;
}

function resolveRelativeImport(
  fromPath: string,
  rel: string,
  pathSet: Set<string>,
): string | null {
  const dir = fromPath.split("/").slice(0, -1);
  const parts = rel.split("/");
  const stack = [...dir];

  for (const part of parts) {
    if (part === "..") stack.pop();
    else if (part !== "." && part !== "") stack.push(part);
  }

  const joined = stack.join("/");
  for (const candidate of pathCandidates(joined)) {
    if (pathSet.has(candidate)) return candidate;
  }
  return null;
}