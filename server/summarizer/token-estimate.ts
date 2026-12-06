import type { SourceFileInput } from "./types";

/** Rough tokenizer proxy used for batch packing (Groq docs: ~chars/4). */
export function estimateTokensFromChars(charCount: number): number {
  return Math.ceil(charCount / 4);
}

export function estimateTokensForText(text: string): number {
  return estimateTokensFromChars(text.length);
}

/**
 * Pack files into batches where each batch's condensed content stays under `maxPayloadTokens`.
 */
export function packFilesIntoTokenBatches(
  files: SourceFileInput[],
  estimateContentTokens: (file: SourceFileInput) => number,
  maxPayloadTokens: number,
): SourceFileInput[][] {
  const batches: SourceFileInput[][] = [];
  let current: SourceFileInput[] = [];
  let currentTokens = 0;

  const flush = () => {
    if (current.length > 0) {
      batches.push(current);
      current = [];
      currentTokens = 0;
    }
  };

  for (const file of files) {
    const fileTokens = estimateContentTokens(file);
    const alone = fileTokens >= maxPayloadTokens;

    if (alone) {
      flush();
      batches.push([file]);
      continue;
    }

    if (current.length > 0 && currentTokens + fileTokens > maxPayloadTokens) {
      flush();
    }

    current.push(file);
    currentTokens += fileTokens;
  }

  flush();
  return batches;
}

export interface TokenBatchStats {
  batchCount: number;
  totalEstimatedInputTokens: number;
  avgTokensPerFile: number;
  maxBatchTokens: number;
}

export function summarizeTokenBatchStats(
  batches: SourceFileInput[][],
  estimateContentTokens: (file: SourceFileInput) => number,
  promptOverheadPerBatch: number,
): TokenBatchStats {
  let totalFileTokens = 0;
  let maxBatch = 0;
  let fileCount = 0;

  for (const batch of batches) {
    let batchTokens = promptOverheadPerBatch;
    for (const f of batch) {
      const t = estimateContentTokens(f);
      totalFileTokens += t;
      batchTokens += t;
      fileCount += 1;
    }
    maxBatch = Math.max(maxBatch, batchTokens);
  }

  return {
    batchCount: batches.length,
    totalEstimatedInputTokens: totalFileTokens + batches.length * promptOverheadPerBatch,
    avgTokensPerFile: fileCount > 0 ? Math.round(totalFileTokens / fileCount) : 0,
    maxBatchTokens: maxBatch,
  };
}