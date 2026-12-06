import { condenseFileContent, splitIntoChunks } from "./condense";
import { mergeChunkSummaries, summarizeBatchWithGemini } from "./gemini";
import type {
  BatchSummaryRequest,
  BatchSummaryResult,
  SourceFileInput,
} from "./types";
import { SUMMARIZER_BATCH_SIZE } from "./types";

export function chunkFilesForBatching(
  files: SourceFileInput[],
  batchSize = SUMMARIZER_BATCH_SIZE,
): SourceFileInput[][] {
  const batches: SourceFileInput[][] = [];
  for (let i = 0; i < files.length; i += batchSize) {
    batches.push(files.slice(i, i + batchSize));
  }
  return batches;
}

export interface PreparedFileForSummary {
  input: SourceFileInput;
  condensed: ReturnType<typeof condenseFileContent>;
  chunks: string[];
}

export function prepareFileForSummary(
  input: SourceFileInput,
): PreparedFileForSummary {
  const condensed = condenseFileContent(input);
  const chunks = condensed.wasChunked
    ? splitIntoChunks(condensed.condensed, 8000)
    : [condensed.condensed];

  return { input, condensed, chunks };
}

/**
 * End-to-end batch pipeline (stubbed Gemini calls).
 * TODO: For chunked files, summarize each chunk then mergeChunkSummaries.
 */
export async function summarizeFilesInBatches(
  files: SourceFileInput[],
): Promise<BatchSummaryResult[]> {
  const batches = chunkFilesForBatching(files);
  const results: BatchSummaryResult[] = [];

  for (const batch of batches) {
    const prepared = batch.map(prepareFileForSummary);
    const request: BatchSummaryRequest = {
      files: prepared.map((p) => ({
        ...p.input,
        content: p.condensed.condensed,
      })),
    };

    const batchResults = await summarizeBatchWithGemini(request);
    results.push(...batchResults);
  }

  // Placeholder for map-reduce path when chunks.length > 1
  for (const p of files.map(prepareFileForSummary)) {
    if (p.chunks.length > 1) {
      await mergeChunkSummaries(p.input.path, []);
    }
  }

  return results;
}