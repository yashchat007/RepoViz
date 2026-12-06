import type { GraphEdgeVerb } from "@shared/types";

export interface GeminiFileAnalysis {
  path: string;
  summary: string;
  bullets: string[];
  category: string;
  connections: { targetPath: string; verb: GraphEdgeVerb }[];
  classes: {
    name: string;
    description: string;
    calls: string[];
  }[];
}

export interface GeminiBatchResponse {
  files: GeminiFileAnalysis[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object");
}

export function normalizeFileAnalysis(
  raw: unknown,
  fallbackPath: string,
): GeminiFileAnalysis {
  const o = isRecord(raw) ? raw : {};
  const connectionsRaw = Array.isArray(o.connections) ? o.connections : [];
  const classesRaw = Array.isArray(o.classes) ? o.classes : [];
  const bulletsRaw = Array.isArray(o.bullets) ? o.bullets : [];

  return {
    path: typeof o.path === "string" ? o.path : fallbackPath,
    summary: typeof o.summary === "string" ? o.summary : "",
    bullets: bulletsRaw.filter((b): b is string => typeof b === "string"),
    category: typeof o.category === "string" ? o.category : "CODE",
    connections: connectionsRaw
      .filter(isRecord)
      .map((c) => ({
        targetPath: typeof c.targetPath === "string" ? c.targetPath : "",
        verb: (typeof c.verb === "string" ? c.verb : "imports") as GraphEdgeVerb,
      }))
      .filter((c) => c.targetPath),
    classes: classesRaw
      .filter(isRecord)
      .map((c) => ({
        name: typeof c.name === "string" ? c.name : "Symbol",
        description: typeof c.description === "string" ? c.description : "",
        calls: Array.isArray(c.calls)
          ? c.calls.filter((x): x is string => typeof x === "string")
          : [],
      })),
  };
}

export function parseGeminiBatchResponse(raw: unknown): GeminiBatchResponse {
  if (!isRecord(raw)) return { files: [] };
  const filesRaw = raw.files;
  if (!Array.isArray(filesRaw)) return { files: [] };
  return {
    files: filesRaw.map((f, i) =>
      normalizeFileAnalysis(f, `unknown-${i}`),
    ),
  };
}

function normalizeRepoPath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\.\//, "");
}

/** Map model output paths onto the exact indexed repo paths. */
export function lookupParsedFileForRequest(
  requestPath: string,
  parsed: GeminiFileAnalysis[],
  consumed: Set<string>,
): GeminiFileAnalysis | undefined {
  const withSummary = parsed.filter(
    (f) => f.summary.trim() && !consumed.has(f.path),
  );

  const exact = withSummary.find((f) => f.path === requestPath);
  if (exact) return exact;

  const reqLower = requestPath.toLowerCase();
  const caseInsensitive = withSummary.find(
    (f) => f.path.toLowerCase() === reqLower,
  );
  if (caseInsensitive) return caseInsensitive;

  const reqNorm = normalizeRepoPath(requestPath);
  const suffix = withSummary.find((f) => {
    const p = normalizeRepoPath(f.path);
    return reqNorm === p || reqNorm.endsWith(`/${p}`) || p.endsWith(`/${reqNorm}`);
  });
  if (suffix) return suffix;

  const base = requestPath.split("/").pop();
  if (base) {
    const baseLower = base.toLowerCase();
    const matches = withSummary.filter((f) => {
      const b = f.path.split("/").pop() ?? "";
      return b === base || b.toLowerCase() === baseLower;
    });
    if (matches.length === 1) return matches[0];
  }

  return undefined;
}

/** Accept partial model output; align to requested paths. */
export function mergeBatchAnalysesWithRequest(
  requestPaths: string[],
  parsed: GeminiFileAnalysis[],
): GeminiFileAnalysis[] {
  const consumed = new Set<string>();
  return requestPaths.map((path) => {
    const hit = lookupParsedFileForRequest(path, parsed, consumed);
    if (hit) {
      consumed.add(hit.path);
      return normalizeFileAnalysis({ ...hit, path }, path);
    }
    return normalizeFileAnalysis({}, path);
  });
}

export function salvageJsonObject(text: string): unknown | null {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

/** Extract fully closed objects from a truncated {"files":[...]} payload. */
export function salvageCompleteFileObjectsFromBatchJson(
  text: string,
): GeminiFileAnalysis[] {
  const filesKey = text.indexOf('"files"');
  if (filesKey < 0) return [];

  const arrayStart = text.indexOf("[", filesKey);
  if (arrayStart < 0) return [];

  const results: GeminiFileAnalysis[] = [];
  let i = arrayStart + 1;

  while (i < text.length) {
    while (i < text.length && /[\s,]/.test(text[i]!)) i += 1;
    if (i >= text.length || text[i] === "]") break;
    if (text[i] !== "{") {
      i += 1;
      continue;
    }

    const start = i;
    let depth = 0;
    let inString = false;
    let escape = false;

    for (; i < text.length; i += 1) {
      const c = text[i]!;
      if (inString) {
        if (escape) escape = false;
        else if (c === "\\") escape = true;
        else if (c === '"') inString = false;
        continue;
      }
      if (c === '"') {
        inString = true;
        continue;
      }
      if (c === "{") depth += 1;
      else if (c === "}") {
        depth -= 1;
        if (depth === 0) {
          const slice = text.slice(start, i + 1);
          try {
            results.push(
              normalizeFileAnalysis(
                JSON.parse(slice) as unknown,
                `salvaged-${results.length}`,
              ),
            );
          } catch {
            // skip malformed object
          }
          i += 1;
          break;
        }
      }
    }
  }

  return results;
}

export function parseBatchResponseFromText(text: string): GeminiBatchResponse {
  const trimmed = text.trim();
  try {
    return parseGeminiBatchResponse(JSON.parse(trimmed) as unknown);
  } catch {
  // fall through
  }

  const salvaged = salvageJsonObject(trimmed);
  if (salvaged) {
    const parsed = parseGeminiBatchResponse(salvaged);
    if (parsed.files.length > 0) return parsed;
  }

  const objects = salvageCompleteFileObjectsFromBatchJson(trimmed);
  if (objects.length > 0) {
    return { files: objects };
  }

  return { files: [] };
}