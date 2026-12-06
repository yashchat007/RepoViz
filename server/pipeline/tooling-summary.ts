import type { GeminiFileAnalysis } from "@server/summarizer/schemas";
import { isToolingRepoPath } from "@shared/repo-paths";

import { guessImportConnections } from "./import-heuristics";

export function buildStaticToolingAnalysis(
  path: string,
  content: string,
  allPaths: string[],
): GeminiFileAnalysis {
  const kind = isToolingRepoPath(path) ? "tooling/config" : "support";
  return {
    path,
    summary: `Tooling or config file (${kind}) — skipped for AI to save quota. Listed for graph context only.`,
    bullets: [
      "Static one-line summary (no LLM call)",
      "Toggle tooling in the graph to focus on app flow",
    ],
    category: "CONFIG",
    connections: guessImportConnections(path, content, allPaths).slice(0, 8),
    classes: [],
  };
}