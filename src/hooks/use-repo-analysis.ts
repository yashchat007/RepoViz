"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback, useState } from "react";

import type {
  AnalyzeApiError,
  AnalyzeProgressEvent,
  FileInspectorData,
  RepoAnalysisResult,
} from "@shared/pipeline";
import type { ClassGraph, FileGraph } from "@shared/types";

export const DEFAULT_REPO_URL = "https://github.com/yashchat007/graphite";

export type AnalysisPhase =
  | { status: "idle" }
  | { status: "loading"; progress: AnalyzeProgressEvent | null }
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
  reset: () => void;
}

const EMPTY_GRAPH: FileGraph = { nodes: [], edges: [] };

function parseNdjsonLine(line: string): AnalyzeProgressEvent | RepoAnalysisResult | AnalyzeApiError {
  try {
    return JSON.parse(line) as AnalyzeProgressEvent | RepoAnalysisResult | AnalyzeApiError;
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

async function readAnalyzeErrorBody(response: Response): Promise<AnalyzeApiError> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      const data = (await response.json()) as Partial<AnalyzeApiError> & {
        message?: string;
        code?: string;
      };
      if (data.type === "error" && data.message) {
        return {
          type: "error",
          code: data.code ?? `HTTP_${response.status}`,
          message: data.message,
          details: data.details,
        };
      }
      return {
        type: "error",
        code: data.code ?? `HTTP_${response.status}`,
        message: data.message ?? `Analyze request failed (${response.status})`,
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
  const [phase, setPhase] = useState<AnalysisPhase>({ status: "idle" });
  const [fileGraph, setFileGraph] = useState<FileGraph>(EMPTY_GRAPH);
  const [classGraphs, setClassGraphs] = useState<Record<string, ClassGraph>>({});
  const [inspectors, setInspectors] = useState<Record<string, FileInspectorData>>({});
  const [treePaths, setTreePaths] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  const reset = useCallback(() => {
    setPhase({ status: "idle" });
    setFileGraph(EMPTY_GRAPH);
    setClassGraphs({});
    setInspectors({});
    setTreePaths([]);
    setWarnings([]);
  }, []);

  const run = useCallback(
    async (repoUrl = DEFAULT_REPO_URL) => {
      setPhase({ status: "loading", progress: null });
      setWarnings([]);

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
        };

        if (isSignedIn) {
          const token = await getToken();
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
        }

        const response = await fetch("/api/repos/analyze", {
          method: "POST",
          credentials: "same-origin",
          headers,
          body: JSON.stringify({ repoUrl }),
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
              setPhase({ status: "loading", progress: event });
            } else if ("type" in event && event.type === "result") {
              gotResult = true;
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
        setPhase({
          status: "error",
          error: {
            type: "error",
            code: "NETWORK",
            message: e instanceof Error ? e.message : "Network error",
          },
        });
      }
    },
    [getToken, isSignedIn],
  );

  return {
    phase,
    fileGraph,
    classGraphs,
    inspectors,
    treePaths,
    warnings,
    run,
    reset,
  };
}