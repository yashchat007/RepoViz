import type { RepoFileBlob } from "@server/github/ingest";
import type { GeminiFileAnalysis } from "@server/summarizer/schemas";
import type { BatchSummaryResult } from "@server/summarizer/types";

import type { NotSummarizedReason } from "@shared/coverage";

import { buildUnsummarizedFileAnalysis } from "./unsummarized-analysis";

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
  reason: NotSummarizedReason,
): GeminiFileAnalysis[] {
  const added: GeminiFileAnalysis[] = [];
  for (const file of files) {
    if (analyses.has(file.path)) continue;
    const placeholder = buildUnsummarizedFileAnalysis(
      file.path,
      file.content,
      allPaths,
      reason,
    );
    analyses.set(file.path, placeholder);
    added.push(placeholder);
  }
  return added;
}