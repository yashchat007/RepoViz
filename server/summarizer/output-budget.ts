/** Completion token budget scales with batch size (~250–300 tokens per file). */
export function maxOutputTokensForBatchFileCount(fileCount: number): number {
  const n = Math.max(1, fileCount);
  const perFile = 275;
  return Math.min(4_096, Math.max(400, n * perFile));
}

export function splitBatchInHalf<T>(items: T[]): [T[], T[]] {
  if (items.length <= 1) return [items, []];
  const mid = Math.ceil(items.length / 2);
  return [items.slice(0, mid), items.slice(mid)];
}