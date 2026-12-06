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

/** Package / bare specifiers that do not resolve to in-repo paths (shown as external in inspector). */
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
      if (spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("~/")) {
        const internal = resolveModuleSpecifier(sourcePath, spec, pathSet);
        if (internal) continue;
      } else if (resolveModuleSpecifier(sourcePath, spec, pathSet)) {
        continue;
      }
      if (seen.has(spec)) continue;
      seen.add(spec);
      out.push({ specifier: spec, label: spec });
    }
  }

  return out.slice(0, 32);
}

function resolveModuleSpecifier(
  fromPath: string,
  spec: string,
  pathSet: Set<string>,
): string | null {
  if (spec.startsWith("@/")) {
    return resolveBarePath(`src/${spec.slice(2)}`, pathSet);
  }
  if (spec.startsWith("~/")) {
    const tail = spec.slice(2);
    return resolveBarePath(`src/${tail}`, pathSet);
  }
  if (spec.startsWith(".")) {
    return resolveRelativeImport(fromPath, spec, pathSet);
  }
  return null;
}

function resolveBarePath(path: string, pathSet: Set<string>): string | null {
  const candidates = [
    path,
    `${path}.ts`,
    `${path}.tsx`,
    `${path}.js`,
    `${path}/index.ts`,
    `${path}/index.tsx`,
  ];
  return candidates.find((c) => pathSet.has(c)) ?? null;
}

function resolveRelativeImport(
  fromPath: string,
  rel: string,
  pathSet: Set<string>,
): string | null {
  const dir = fromPath.split("/").slice(0, -1);
  const parts = rel.replace(/^\.\//, "").split("/");
  const stack = [...dir];

  for (const part of parts) {
    if (part === "..") stack.pop();
    else if (part !== ".") stack.push(part);
  }

  const candidates = [
    stack.join("/"),
    `${stack.join("/")}.ts`,
    `${stack.join("/")}.tsx`,
    `${stack.join("/")}.js`,
    `${stack.join("/")}/index.ts`,
    `${stack.join("/")}/index.tsx`,
  ];

  return candidates.find((c) => pathSet.has(c)) ?? null;
}