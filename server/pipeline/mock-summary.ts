import type { GeminiFileAnalysis } from "@server/summarizer/schemas";

import { guessImportConnections } from "./import-heuristics";

export type MockSummaryReason =
  | "no_api_key"
  | "summarizer_error"
  | "time_budget"
  | "ai_limit";

export function buildMockFileAnalysis(
  path: string,
  content: string,
  contentSha: string,
  allPaths: string[],
  reason: MockSummaryReason = "no_api_key",
): GeminiFileAnalysis {
  void contentSha;
  const firstLines = content
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 6)
    .join(" ");

  const summaryByReason: Record<MockSummaryReason, string> = {
    no_api_key: `[Mock — add GROQ_API_KEY or GEMINI_API_KEY] ${path} appears to be a source file. First lines: ${firstLines.slice(0, 180)}…`,
    summarizer_error: `Summary unavailable (AI error), placeholder shown. ${path} — ${firstLines.slice(0, 160)}…`,
    time_budget: `Summary skipped (analysis time budget). ${path} — ${firstLines.slice(0, 160)}…`,
    ai_limit: `Summary skipped (free AI daily limit). ${path} — ${firstLines.slice(0, 160)}…`,
  };

  const bulletsByReason: Record<MockSummaryReason, string[]> = {
    no_api_key: [
      "Mock summary only (no Groq/Gemini key)",
      "Add GROQ_API_KEY (primary) or GEMINI_API_KEY (fallback)",
    ],
    summarizer_error: [
      "The AI summarizer could not complete this file",
      "Showing a placeholder until analysis succeeds",
    ],
    time_budget: [
      "Analysis stopped early to finish within the server time limit",
      "Re-run or rely on cache after partial success",
    ],
    ai_limit: [
      "Free-tier AI limit reached for today",
      "Cached files are unchanged; try again tomorrow",
    ],
  };

  return {
    path,
    summary: summaryByReason[reason],
    bullets: bulletsByReason[reason],
    category: guessCategory(path),
    connections: guessImportConnections(path, content, allPaths),
    classes: [],
  };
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