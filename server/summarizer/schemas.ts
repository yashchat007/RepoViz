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

/** Accept partial model output; align to requested paths. */
export function mergeBatchAnalysesWithRequest(
  requestPaths: string[],
  parsed: GeminiFileAnalysis[],
): GeminiFileAnalysis[] {
  const byPath = new Map(parsed.map((f) => [f.path, f]));
  return requestPaths.map((path) => {
    const hit = byPath.get(path);
    return hit ? normalizeFileAnalysis(hit, path) : normalizeFileAnalysis({}, path);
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