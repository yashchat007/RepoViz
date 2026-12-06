import type { GeminiFileAnalysis } from "@server/summarizer/schemas";
import type { NotSummarizedReason } from "@shared/coverage";

import { guessImportConnections } from "./import-heuristics";

/** Detect legacy cached placeholder text so we do not treat it as a real summary. */
export function isPlaceholderSummaryText(summary: string): boolean {
  const s = summary.trim();
  if (!s) return true;
  if (s.startsWith("[Mock")) return true;
  if (s.startsWith("Summary unavailable")) return true;
  if (s.startsWith("Summary skipped")) return true;
  return false;
}

export function buildUnsummarizedFileAnalysis(
  path: string,
  content: string,
  allPaths: string[],
  reason: NotSummarizedReason,
): GeminiFileAnalysis {
  return {
    path,
    summary: "",
    bullets: [],
    category: guessCategory(path),
    connections: guessImportConnections(path, content, allPaths),
    classes: [],
    notSummarizedReason: reason,
  } as GeminiFileAnalysis & { notSummarizedReason?: NotSummarizedReason };
}

function guessCategory(path: string): string {
  const name = path.toLowerCase();
  if (name.includes("auth")) return "AUTH";
  if (name.includes("api") || name.includes("route")) return "API";
  if (name.includes("store") || name.includes("state")) return "STATE";
  if (name.includes("db") || name.includes("prisma")) return "DB";
  if (name.endsWith(".tsx") || name.includes("component")) return "UI";
  return "CODE";
}

export function analysisIsSummarized(
  analysis: GeminiFileAnalysis,
  options?: { toolingPath?: boolean },
): boolean {
  if (options?.toolingPath) return true;
  if (isPlaceholderSummaryText(analysis.summary)) return false;
  const extra = analysis as GeminiFileAnalysis & { notSummarizedReason?: NotSummarizedReason };
  return !extra.notSummarizedReason;
}