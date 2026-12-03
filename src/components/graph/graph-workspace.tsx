"use client";

import { useCallback, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { ClassesGraphLayer } from "./classes-graph-layer";
import { FilesGraphLayer } from "./files-graph-layer";
import { GraphErrorState } from "./graph-error-state";

const PLACEHOLDER_FILE_GRAPH: FileGraph = {
  nodes: [
    {
      id: "src/app/page.tsx",
      path: "src/app/page.tsx",
      summary: "Landing page and sign-in entry.",
    },
    {
      id: "src/middleware.ts",
      path: "src/middleware.ts",
      summary: "Clerk middleware protecting /app routes.",
    },
    {
      id: "server/github/client.ts",
      path: "server/github/client.ts",
      summary: "Typed GitHub REST client with rate-limit metadata.",
    },
  ],
  edges: [
    {
      id: "e1",
      source: "src/app/page.tsx",
      target: "src/middleware.ts",
      verb: "authorizes",
    },
    {
      id: "e2",
      source: "src/app/page.tsx",
      target: "server/github/client.ts",
      verb: "fetches",
    },
  ],
};

const PLACEHOLDER_CLASS_GRAPH: ClassGraph = {
  filePath: "server/github/client.ts",
  nodes: [
    {
      id: "GitHubClient",
      name: "GitHubClient",
      description: "Wraps GitHub REST calls with typed errors.",
      filePath: "server/github/client.ts",
    },
  ],
  edges: [],
};

type Layer = "files" | "classes";

export function GraphWorkspace() {
  const [layer, setLayer] = useState<Layer>("files");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const handleFileSelect = useCallback(async (filePath: string) => {
    setLoadingDetail(true);
    setError(null);
    try {
      // TODO: Load class graph from API + parser/summarizer pipeline
      await new Promise((r) => setTimeout(r, 400));
      setSelectedFile(filePath);
      setLayer("classes");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load class graph");
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const handleBackToFiles = useCallback(() => {
    setLayer("files");
    setSelectedFile(null);
    setError(null);
  }, []);

  if (error) {
    return <GraphErrorState message={error} onRetry={() => setError(null)} />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-zinc-800 px-4 py-3 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-sm font-semibold">Graph workspace</h1>
          <p className="text-xs text-zinc-500">
            Layer 1: files · Layer 2: classes (placeholder data)
          </p>
        </div>
        {layer === "classes" && (
          <button
            type="button"
            onClick={handleBackToFiles}
            className="text-xs rounded border border-zinc-700 px-2 py-1 hover:bg-zinc-900"
          >
            ← Back to files
          </button>
        )}
      </header>

      <div className="flex-1 min-h-[70vh]">
        {layer === "files" && (
          <FilesGraphLayer
            graph={PLACEHOLDER_FILE_GRAPH}
            onSelectFile={handleFileSelect}
          />
        )}
        {layer === "classes" && (
          <>
            {loadingDetail ? (
              <p className="p-6 text-sm text-zinc-400">Loading class diagram…</p>
            ) : (
              <ClassesGraphLayer
                graph={{
                  ...PLACEHOLDER_CLASS_GRAPH,
                  filePath: selectedFile ?? PLACEHOLDER_CLASS_GRAPH.filePath,
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}