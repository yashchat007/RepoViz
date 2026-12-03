import type { GeminiFileAnalysis } from "@server/summarizer/schemas";

import { guessImportConnections } from "./import-heuristics";

export function buildMockFileAnalysis(
  path: string,
  content: string,
  contentSha: string,
  allPaths: string[],
): GeminiFileAnalysis {
  const firstLines = content
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 6)
    .join(" ");

  return {
    path,
    summary: `[Mock — add GEMINI_API_KEY] ${path} appears to be a source file. First lines suggest: ${firstLines.slice(0, 180)}…`,
    bullets: [
      "Mock summary only (Gemini not configured)",
      "Connect Gemini for beginner-friendly explanations",
    ],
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