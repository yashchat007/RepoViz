"use client";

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
}

const EMPTY_GRAPH: FileGraph = { nodes: [], edges: [] };

export function useRepoAnalysis(): AnalysisViewModel {
  const [phase, setPhase] = useState<AnalysisPhase>({ status: "idle" });
  const [fileGraph, setFileGraph] = useState<FileGraph>(EMPTY_GRAPH);
  const [classGraphs, setClassGraphs] = useState<Record<string, ClassGraph>>({});
  const [inspectors, setInspectors] = useState<Record<string, FileInspectorData>>({});
  const [treePaths, setTreePaths] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  const run = useCallback(async (repoUrl = DEFAULT_REPO_URL) => {
    setPhase({ status: "loading", progress: null });
    setWarnings([]);

    try {
      const response = await fetch("/api/repos/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Analyze request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as
            | AnalyzeProgressEvent
            | RepoAnalysisResult
            | AnalyzeApiError;

          if ("type" in event && event.type === "progress") {
            setPhase({ status: "loading", progress: event });
          } else if ("type" in event && event.type === "result") {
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
  }, []);

  return {
    phase,
    fileGraph,
    classGraphs,
    inspectors,
    treePaths,
    warnings,
    run,
  };
}