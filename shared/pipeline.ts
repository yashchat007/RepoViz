import type { ClassGraph, FileGraph } from "./types";

export type AnalyzeStage =
  | "config_check"
  | "github_tree"
  | "github_files"
  | "cache_lookup"
  | "summarize"
  | "graph_build"
  | "done";

export type SummaryProviderKind = "groq" | "gemini";

export interface AnalyzeProgressEvent {
  type: "progress";
  stage: AnalyzeStage;
  message: string;
  percent: number;
  summaryProvider?: SummaryProviderKind;
  summaryModel?: string;
  batchIndex?: number;
  batchTotal?: number;
}

export interface FileInspectorData {
  path: string;
  summary: string;
  bullets: string[];
  connects: { label: string; detail: string }[];
  codePreview: string;
  category?: string;
  metrics?: string;
  /** When true, summary was generated locally without Gemini */
  isMock?: boolean;
  contentSha: string;
}

export interface RepoAnalysisMeta {
  repoUrl: string;
  owner: string;
  repo: string;
  githubAuth: "oauth" | "anonymous";
  geminiMode: "live" | "mock";
  summaryProvider?: SummaryProviderKind | "mock";
  cacheEnabled: boolean;
  warnings: string[];
  rateLimit?: {
    remaining: number;
    limit: number;
  };
  tokenEstimates?: {
    batches: number;
    avgTokensPerFile: number;
    totalEstimatedInputTokens: number;
    maxBatchTokens: number;
  };
}

export interface RepoAnalysisResult {
  type: "result";
  fileGraph: FileGraph;
  classGraphs: Record<string, ClassGraph>;
  inspectors: Record<string, FileInspectorData>;
  treePaths: string[];
  meta: RepoAnalysisMeta;
}

export type AnalyzeStreamEvent = AnalyzeProgressEvent | RepoAnalysisResult;

export interface AnalyzeApiError {
  type: "error";
  code: string;
  message: string;
  missingKey?: string;
  details?: unknown;
}