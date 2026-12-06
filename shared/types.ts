/** Shared graph and summary types for RepoViz. */

export type FileNodeId = string;

export interface FileGraphNode {
  id: FileNodeId;
  path: string;
  summary: string;
  language?: string;
  /** UI pill label, e.g. UI, API, STATE */
  category?: string;
  /** Display line e.g. "5 imports · 142 lines" */
  metrics?: string;
  /** Whether this file has a real summary (AI, cache, or tooling static). */
  summarized?: boolean;
}

export type GraphEdgeVerb =
  | "imports"
  | "exports"
  | "renders"
  | "fetches"
  | "authorizes"
  | "calls"
  | "extends"
  | "implements"
  | (string & {});

export interface FileGraphEdge {
  id: string;
  source: FileNodeId;
  target: FileNodeId;
  verb: GraphEdgeVerb;
  label?: string;
}

export interface FileGraph {
  nodes: FileGraphNode[];
  edges: FileGraphEdge[];
}

export interface ClassGraphNode {
  id: string;
  name: string;
  description: string;
  filePath: string;
}

export interface ClassGraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface ClassGraph {
  filePath: string;
  nodes: ClassGraphNode[];
  edges: ClassGraphEdge[];
}

export interface FileSummary {
  path: string;
  contentSha: string;
  summary: string;
  updatedAt: string;
}

export interface RepoVizErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: RepoVizErrorPayload };