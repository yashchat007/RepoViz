"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback, useRef, useState } from "react";

import type {
  AnalyzeApiError,
  AnalyzeFileIndexEvent,
  AnalyzeFileReadyEvent,
  AnalyzeProgressEvent,
  AnalyzeStreamEvent,
  FileInspectorData,
  RepoAnalysisResult,
} from "@shared/pipeline";
import type { ClassGraph, FileGraph, FileGraphEdge } from "@shared/types";

import { ensureNonEmptyMessage } from "@/lib/analyze-client-errors";

export const DEFAULT_REPO_URL = "https://github.com/yashchat007/graphite";

export interface LoadingMeta {
  startedAt: number;
  lastEventAt: number;
  readyPaths: Set<string>;
  currentFileLabel: string | null;
  partialNotice: string | null;
  layoutActive: boolean;
  finishing: boolean;
}

export type AnalysisPhase =
  | { status: "idle" }
  | { status: "loading"; progress: AnalyzeProgressEvent | null; meta: LoadingMeta }
  | { status: "success"; data: RepoAnalysisResult }
  | { status: "error"; error: AnalyzeApiError };

export interface AnalysisViewModel {
  phase: AnalysisPhase;
  fileGraph: FileGraph;
  classGraphs: Record<string, ClassGraph>;
  inspectors: Record<string, FileInspectorData>;
  treePaths: string[];
  warnings: string[];
  run: (repoUrl?: string) => Promise<void>;
  cancel: () => void;
  reset: () => void;
  summarizeFile: (path: string) => Promise<boolean>;
}

const EMPTY_GRAPH: FileGraph = { nodes: [], edges: [] };

function parseNdjsonLine(line: string): AnalyzeStreamEvent | AnalyzeApiError {
  try {
    return JSON.parse(line) as AnalyzeStreamEvent | AnalyzeApiError;
  } catch (e) {
    const snippet = line.trim().slice(0, 120);
    const looksHtml = snippet.startsWith("<!") || snippet.startsWith("<html");
    throw new Error(
      looksHtml
        ? "Server returned HTML instead of analysis data (often a sign-in or routing issue)."
        : `Invalid analysis stream: ${e instanceof Error ? e.message : "parse error"}${snippet ? ` — ${snippet}` : ""}`,
    );
  }
}

function mergeFileReady(
  graph: FileGraph,
  event: AnalyzeFileReadyEvent,
): FileGraph {
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  nodeById.set(event.node.id, event.node);

  const edgeIds = new Set(graph.edges.map((e) => e.id));
  const edges: FileGraphEdge[] = [...graph.edges];
  for (const e of event.newEdges) {
    if (!edgeIds.has(e.id)) {
      edgeIds.add(e.id);
      edges.push(e);
    }
  }

  return {
    nodes: [...nodeById.values()].sort((a, b) => a.path.localeCompare(b.path)),
    edges,
  };
}

function detectPartialNotice(inspector: FileInspectorData): string | null {
  if (inspector.summarized) return null;
  if (inspector.notSummarizedReason === "ai_limit") {
    return "Free AI limit reached for today; some files are not summarized";
  }
  if (inspector.notSummarizedReason === "time_budget") {
    return "Analysis time budget reached; some files are not summarized";
  }
  return null;
}

async function readAnalyzeErrorBody(response: Response): Promise<AnalyzeApiError> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      const data = (await response.json()) as Partial<AnalyzeApiError> & {
        message?: string;
        code?: string;
      };
      const code = data.code ?? `HTTP_${response.status}`;
      const fallback = `Analyze request failed (${response.status})`;
      return {
        type: "error",
        code,
        message: ensureNonEmptyMessage(data.message, fallback),
        details: data.details,
      };
    } catch {
      /* fall through */
    }
  }

  const text = await response.text();
  const looksHtml = text.trimStart().startsWith("<!");
  return {
    type: "error",
    code: looksHtml ? "INVALID_RESPONSE" : `HTTP_${response.status}`,
    message: looksHtml
      ? "Server returned an HTML page instead of analysis data."
      : text.slice(0, 280) || `Analyze request failed (${response.status})`,
  };
}

export function useRepoAnalysis(): AnalysisViewModel {
  const { getToken, isSignedIn } = useAuth();
  const abortRef = useRef<AbortController | null>(null);

  const [phase, setPhase] = useState<AnalysisPhase>({ status: "idle" });
  const [fileGraph, setFileGraph] = useState<FileGraph>(EMPTY_GRAPH);
  const [classGraphs, setClassGraphs] = useState<Record<string, ClassGraph>>({});
  const [inspectors, setInspectors] = useState<Record<string, FileInspectorData>>({});
  const [treePaths, setTreePaths] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPhase({
      status: "error",
      error: {
        type: "error",
        code: "CANCELLED",
        message: "Analysis cancelled.",
      },
    });
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPhase({ status: "idle" });
    setFileGraph(EMPTY_GRAPH);
    setClassGraphs({});
    setInspectors({});
    setTreePaths([]);
    setWarnings([]);
  }, []);

  const run = useCallback(
    async (repoUrl = DEFAULT_REPO_URL) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const startedAt = Date.now();
      const readyPaths = new Set<string>();

      const initialMeta: LoadingMeta = {
        startedAt,
        lastEventAt: startedAt,
        readyPaths,
        currentFileLabel: null,
        partialNotice: null,
        layoutActive: false,
        finishing: false,
      };

      setPhase({ status: "loading", progress: null, meta: initialMeta });
      setWarnings([]);
      setFileGraph(EMPTY_GRAPH);
      setClassGraphs({});
      setInspectors({});
      setTreePaths([]);

      const touch = (patch: Partial<LoadingMeta>) => {
        const at = Date.now();
        setPhase((prev) => {
          if (prev.status !== "loading") return prev;
          return {
            status: "loading",
            progress: prev.progress,
            meta: {
              ...prev.meta,
              ...patch,
              lastEventAt: patch.lastEventAt ?? at,
              readyPaths: patch.readyPaths ?? prev.meta.readyPaths,
            },
          };
        });
      };

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
        };

        if (isSignedIn) {
          const token = await getToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch("/api/repos/analyze", {
          method: "POST",
          credentials: "same-origin",
          headers,
          body: JSON.stringify({ repoUrl }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const apiError = await readAnalyzeErrorBody(response);
          setPhase({ status: "error", error: apiError });
          return;
        }

        if (!response.body) {
          setPhase({
            status: "error",
            error: {
              type: "error",
              code: "INVALID_RESPONSE",
              message: "Analyze response had no body.",
            },
          });
          return;
        }

        const contentType = response.headers.get("content-type") ?? "";
        if (
          contentType.includes("text/html") ||
          (!contentType.includes("ndjson") && !contentType.includes("json") && contentType)
        ) {
          const text = await response.text();
          setPhase({
            status: "error",
            error: {
              type: "error",
              code: "INVALID_RESPONSE",
              message: text.trimStart().startsWith("<!")
                ? "Server returned HTML instead of analysis data."
                : `Unexpected content-type: ${contentType}`,
            },
          });
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let gotResult = false;

        const applyFileIndex = (event: AnalyzeFileIndexEvent) => {
          setTreePaths(event.treePaths);
          setFileGraph(event.fileGraph);
          touch({ lastEventAt: Date.now() });
        };

        const applyFileReady = (event: AnalyzeFileReadyEvent) => {
          if (event.inspector.summarized) {
            readyPaths.add(event.path);
          }
          setFileGraph((g) => mergeFileReady(g, event));
          setInspectors((prev) => ({ ...prev, [event.path]: event.inspector }));
          const notice = detectPartialNotice(event.inspector);
          const label = event.path.split("/").pop() ?? event.path;
          setPhase((prev) => {
            if (prev.status !== "loading") return prev;
            const nextReady = new Set(prev.meta.readyPaths);
            if (event.inspector.summarized) {
              nextReady.add(event.path);
            }
            return {
              status: "loading",
              progress: prev.progress,
              meta: {
                ...prev.meta,
                readyPaths: nextReady,
                currentFileLabel: label,
                partialNotice: notice ?? prev.meta.partialNotice,
                lastEventAt: Date.now(),
              },
            };
          });
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            const event = parseNdjsonLine(line);

            if ("type" in event && event.type === "progress") {
              setPhase((prev) => {
                if (prev.status !== "loading") return prev;
                const layoutActive = event.stage === "graph_build";
                return {
                  status: "loading",
                  progress: event,
                  meta: {
                    ...prev.meta,
                    layoutActive,
                    lastEventAt: Date.now(),
                  },
                };
              });
            } else if ("type" in event && event.type === "file_index") {
              applyFileIndex(event);
            } else if ("type" in event && event.type === "file_ready") {
              applyFileReady(event);
            } else if ("type" in event && event.type === "result") {
              gotResult = true;
              touch({ finishing: true, layoutActive: true });
              await new Promise((r) => setTimeout(r, 420));
              setFileGraph(event.fileGraph);
              setClassGraphs(event.classGraphs);
              setInspectors(event.inspectors);
              setTreePaths(event.treePaths);
              setWarnings(event.meta.warnings);
              setPhase({ status: "success", data: event });
            } else if ("type" in event && event.type === "error") {
              setPhase({ status: "error", error: event });
              return;
            }
          }
        }

        if (buffer.trim()) {
          const event = parseNdjsonLine(buffer);
          if ("type" in event && event.type === "result") {
            gotResult = true;
            setFileGraph(event.fileGraph);
            setClassGraphs(event.classGraphs);
            setInspectors(event.inspectors);
            setTreePaths(event.treePaths);
            setWarnings(event.meta.warnings);
            setPhase({ status: "success", data: event });
            return;
          }
          if ("type" in event && event.type === "error") {
            setPhase({ status: "error", error: event });
            return;
          }
        }

        if (!gotResult) {
          setPhase({
            status: "error",
            error: {
              type: "error",
              code: "STREAM_INCOMPLETE",
              message: "Analysis stream ended before a result was received.",
            },
          });
        }
      } catch (e) {
        if (controller.signal.aborted) return;
        setPhase({
          status: "error",
          error: {
            type: "error",
            code: "NETWORK",
            message: e instanceof Error ? e.message : "Network error",
          },
        });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [getToken, isSignedIn],
  );

  const summarizeFile = useCallback(
    async (path: string): Promise<boolean> => {
      if (phase.status !== "success") return false;
      const repoUrl = phase.data.meta.repoUrl;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (isSignedIn) {
        const token = await getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const response = await fetch("/api/repos/summarize-file", {
        method: "POST",
        credentials: "same-origin",
        headers,
        body: JSON.stringify({ repoUrl, path }),
      });
      if (!response.ok) return false;
      const data = (await response.json()) as {
        summarized: boolean;
        node: import("@shared/types").FileGraphNode;
        inspector: FileInspectorData;
      };
      setInspectors((prev) => ({ ...prev, [path]: data.inspector }));
      setFileGraph((g) => {
        const nodes = g.nodes.map((n) => (n.id === path ? data.node : n));
        return { ...g, nodes };
      });
      return data.summarized;
    },
    [getToken, isSignedIn, phase],
  );

  return {
    phase,
    fileGraph,
    classGraphs,
    inspectors,
    treePaths,
    warnings,
    run,
    cancel,
    reset,
    summarizeFile,
  };
}