import type { RepoFileBlob } from "@server/github/ingest";
import type { GeminiFileAnalysis } from "@server/summarizer/schemas";
import type { BatchSummaryResult } from "@server/summarizer/types";

import { buildMockFileAnalysis, type MockSummaryReason } from "./mock-summary";

/** Every batch file gets a result row (provider may return a shorter or skewed list). */
export function alignBatchResultsToFiles(
  batch: { path: string; contentSha: string }[],
  results: BatchSummaryResult[],
): BatchSummaryResult[] {
  const byPath = new Map(results.map((r) => [r.path, r]));
  return batch.map((file) => {
    const hit = byPath.get(file.path);
    return (
      hit ?? {
        path: file.path,
        contentSha: file.contentSha,
        summary: "",
        analysis: undefined,
      }
    );
  });
}

export function missingIndexedPaths(
  files: RepoFileBlob[],
  analyses: Map<string, GeminiFileAnalysis>,
): string[] {
  return files.filter((f) => !analyses.has(f.path)).map((f) => f.path);
}

export function fillMissingIndexedFiles(
  files: RepoFileBlob[],
  analyses: Map<string, GeminiFileAnalysis>,
  allPaths: string[],
  reason: MockSummaryReason,
): GeminiFileAnalysis[] {
  const added: GeminiFileAnalysis[] = [];
  for (const file of files) {
    if (analyses.has(file.path)) continue;
    const mock = buildMockFileAnalysis(
      file.path,
      file.content,
      file.sha,
      allPaths,
      reason,
    );
    analyses.set(file.path, mock);
    added.push(mock);
  }
  return added;
}