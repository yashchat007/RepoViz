import type {
  BatchSummaryRequest,
  BatchSummaryResult,
  SummarizerConfig,
} from "./types";

export class SummarizerConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SummarizerConfigError";
  }
}

export class SummarizerNotImplementedError extends Error {
  constructor() {
    super("Gemini summarization is stubbed — wire GEMINI_API_KEY and implement API calls");
    this.name = "SummarizerNotImplementedError";
  }
}

export function getSummarizerConfig(): SummarizerConfig {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new SummarizerConfigError("GEMINI_API_KEY is not set");
  }
  return { apiKey, model: process.env.GEMINI_MODEL ?? "gemini-2.0-flash" };
}

const BEGINNER_PROMPT = `Explain what this source file does in 2-4 simple sentences for a beginner developer. Mention the main responsibility and how it connects to the rest of an app.`;

/**
 * Calls Gemini for one batch (~10 files).
 * TODO: Implement @google/generative-ai or AI SDK call with structured output.
 */
export async function summarizeBatchWithGemini(
  _request: BatchSummaryRequest,
  _config?: SummarizerConfig,
): Promise<BatchSummaryResult[]> {
  throw new SummarizerNotImplementedError();
}

export function buildFilePrompt(path: string, code: string): string {
  return `${BEGINNER_PROMPT}\n\nFilename: ${path}\n\n\`\`\`\n${code}\n\`\`\``;
}

/**
 * Map-reduce merge step after chunk summaries.
 * TODO: Single Gemini call to merge chunk summaries into one file summary.
 */
export async function mergeChunkSummaries(
  _path: string,
  _chunkSummaries: string[],
): Promise<string> {
  throw new SummarizerNotImplementedError();
}