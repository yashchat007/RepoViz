import type { NotSummarizedReason, RepoAnalysisCoverage, RepoIngestReport } from "./coverage";
import type { ClassGraph, FileGraph, FileGraphEdge, FileGraphNode } from "./types";

export type AnalyzeStage =
  | "config_check"
  | "github_tree"
  | "github_files"
  | "cache_lookup"
  | "summarize"
  | "graph_build"
  | "layout"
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

export interface FileInspectorConnect {
  label: string;
  detail: string;
  external?: boolean;
}

export interface FileInspectorData {
  path: string;
  summary: string;
  bullets: string[];
  connects: FileInspectorConnect[];
  codePreview: string;
  category?: string;
  metrics?: string;
  /** True when an AI or tooling summary is present. */
  summarized: boolean;
  notSummarizedReason?: NotSummarizedReason;
  contentSha: string;
}

export interface RepoOverview {
  summary: string;
  bullets: string[];
  fromCache?: boolean;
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
  repoOverview?: RepoOverview;
  tokenEstimates?: {
    batches: number;
    avgTokensPerFile: number;
    totalEstimatedInputTokens: number;
    maxBatchTokens: number;
  };
  ingest?: RepoIngestReport;
  coverage?: RepoAnalysisCoverage;
}

/** Emitted once source files are loaded — skeleton graph for streaming UI. */
export interface AnalyzeFileIndexEvent {
  type: "file_index";
  treePaths: string[];
  fileGraph: FileGraph;
}

/** Emitted when a single file summary is ready (cache hit or AI). */
export interface AnalyzeFileReadyEvent {
  type: "file_ready";
  path: string;
  node: FileGraphNode;
  inspector: FileInspectorData;
  newEdges: FileGraphEdge[];
}

export interface RepoAnalysisResult {
  type: "result";
  fileGraph: FileGraph;
  classGraphs: Record<string, ClassGraph>;
  inspectors: Record<string, FileInspectorData>;
  treePaths: string[];
  meta: RepoAnalysisMeta;
}

export type AnalyzeStreamEvent =
  | AnalyzeProgressEvent
  | AnalyzeFileIndexEvent
  | AnalyzeFileReadyEvent
  | RepoAnalysisResult;

export interface AnalyzeApiError {
  type: "error";
  code: string;
  message: string;
  missingKey?: string;
  details?: unknown;
}