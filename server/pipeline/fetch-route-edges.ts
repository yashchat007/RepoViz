import type { GraphEdgeVerb } from "@shared/types";

/** Map URL path segments to likely repo route files for fetch() heuristics. */
export function inferFetchConnections(
  sourcePath: string,
  content: string,
  repoPaths: string[],
): { targetPath: string; verb: GraphEdgeVerb }[] {
  const pathSet = new Set(repoPaths);
  const apiPaths = repoPaths.filter((p) => /(^|\/)api\//.test(p) || /route\.(ts|js)$/.test(p));
  if (!apiPaths.length) return [];

  const results: { targetPath: string; verb: GraphEdgeVerb }[] = [];
  const seen = new Set<string>();

  const patterns = [
    /fetch\s*\(\s*[`'"]([^`'"]+)[`'"]/g,
    /fetch\s*\(\s*`([^`]+)`/g,
    /fetch\s*\(\s*[`'"](\$\{[^}]+\}[^`'"`]*)[`'"]/g,
  ];

  const templateApi = content.match(/fetch\s*\(\s*`([^`]*\/api\/[^`]*)`/g);
  if (templateApi) {
    for (const raw of templateApi) {
      const inner = raw.match(/`([^`]+)`/)?.[1];
      if (inner) {
        const stub = inner.replace(/\$\{[^}]+\}/g, "x");
        if (stub.includes("/api/")) {
          const target = matchUrlToRouteFile(stub, apiPaths, pathSet);
          if (target && !seen.has(target)) {
            seen.add(target);
            results.push({ targetPath: target, verb: "fetches" });
          }
        }
      }
    }
  }

  for (const re of patterns) {
    for (const match of content.matchAll(re)) {
      const url = match[1];
      if (!url || !url.includes("/api/")) continue;
      const target = matchUrlToRouteFile(url, apiPaths, pathSet);
      if (target && !seen.has(target)) {
        seen.add(target);
        results.push({ targetPath: target, verb: "fetches" });
      }
    }
  }

  return results.slice(0, 6);
}

function matchUrlToRouteFile(
  url: string,
  apiPaths: string[],
  pathSet: Set<string>,
): string | null {
  let pathname = url;
  try {
    if (url.startsWith("http")) {
      pathname = new URL(url).pathname;
    }
  } catch {
    /* relative */
  }

  const apiSegment = pathname.includes("/api/") ? pathname.split("/api/")[1] : pathname;
  const segments = apiSegment.split("/").filter(Boolean).map((s) => s.replace(/\?.*$/, ""));

  const candidates: string[] = [];
  if (segments.length) {
    candidates.push(`src/api/${segments.join("/")}.ts`);
    candidates.push(`src/api/${segments.join("/")}/route.ts`);
    candidates.push(`api/${segments.join("/")}/route.ts`);
    candidates.push(`api/${segments.join("/")}.ts`);
    candidates.push(`src/app/api/${segments.join("/")}/route.ts`);
    candidates.push(`src/pages/api/${segments.join("/")}.ts`);
    candidates.push(`pages/api/${segments.join("/")}.ts`);
    candidates.push(`app/api/${segments.join("/")}/route.ts`);
  }

  for (const c of candidates) {
    if (pathSet.has(c)) return c;
  }

  const tail = segments.join("/");
  return (
    apiPaths.find((p) => {
      const norm = p.replace(/\\/g, "/").toLowerCase();
      return tail && norm.includes(tail.toLowerCase());
    }) ?? null
  );
}