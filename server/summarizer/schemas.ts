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

export function parseGeminiBatchResponse(raw: unknown): GeminiBatchResponse {
  if (!raw || typeof raw !== "object" || !("files" in raw)) {
    return { files: [] };
  }
  const files = (raw as GeminiBatchResponse).files;
  if (!Array.isArray(files)) return { files: [] };
  return {
    files: files.filter(
      (f): f is GeminiFileAnalysis =>
        Boolean(f && typeof f === "object" && "path" in f && "summary" in f),
    ),
  };
}