import type { GraphEdgeVerb } from "@shared/types";

export function guessImportConnections(
  sourcePath: string,
  content: string,
  repoPaths: string[],
): { targetPath: string; verb: GraphEdgeVerb }[] {
  const results: { targetPath: string; verb: GraphEdgeVerb }[] = [];
  const pathSet = new Set(repoPaths);

  const patterns = [
    /from\s+["'](\.[^"']+)["']/g,
    /import\s+["'](\.[^"']+)["']/g,
    /require\(\s*["'](\.[^"']+)["']\s*\)/g,
  ];

  const resolved = new Set<string>();

  for (const re of patterns) {
    for (const match of content.matchAll(re)) {
      const rel = match[1];
      if (!rel) continue;
      const target = resolveRelativeImport(sourcePath, rel, pathSet);
      if (target && !resolved.has(target)) {
        resolved.add(target);
        results.push({ targetPath: target, verb: "imports" });
      }
    }
  }

  if (/fetch\s*\(/.test(content)) {
    const apiLike = repoPaths.find((p) => p.includes("/api/"));
    if (apiLike && !resolved.has(apiLike)) {
      results.push({ targetPath: apiLike, verb: "fetches" });
    }
  }

  return results.slice(0, 8);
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