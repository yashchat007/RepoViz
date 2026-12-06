export const SUMMARIZER_BATCH_SIZE = 10;

export interface SourceFileInput {
  path: string;
  content: string;
  contentSha: string;
  language?: string;
}

export interface CondensedFile {
  path: string;
  contentSha: string;
  condensed: string;
  wasCondensed: boolean;
  wasChunked: boolean;
}

export interface BatchSummaryRequest {
  files: SourceFileInput[];
}

import type { GeminiFileAnalysis } from "./schemas";

export interface BatchSummaryResult {
  path: string;
  contentSha: string;
  summary: string;
  analysis?: GeminiFileAnalysis;
}

export interface SummarizerConfig {
  apiKey: string;
  model?: string;
}