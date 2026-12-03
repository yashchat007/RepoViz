"use client";

import { useCallback, useMemo, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { BottomHud } from "@/components/layout/bottom-hud";
import { FileTree } from "@/components/layout/file-tree";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { TopBar } from "@/components/layout/top-bar";

import { ClassesGraphLayer } from "./classes-graph-layer";
import { FilesGraphLayer } from "./files-graph-layer";
import { GraphErrorState } from "./graph-error-state";

const PLACEHOLDER_FILE_GRAPH: FileGraph = {
  nodes: [
    {
      id: "src/app/page.tsx",
      path: "src/app/page.tsx",
      summary: "Landing page, ivory canvas, and peach sign-in.",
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
    {
      id: "src/components/graph/graph-workspace.tsx",
      path: "src/components/graph/graph-workspace.tsx",
      summary: "Workspace shell: tree, dual graph layers, inspector, HUD.",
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
      source: "src/components/graph/graph-workspace.tsx",
      target: "server/github/client.ts",
      verb: "fetches",
    },
    {
      id: "e3",
      source: "src/components/graph/graph-workspace.tsx",
      target: "src/app/page.tsx",
      verb: "renders",
    },
  ],
};

const PLACEHOLDER_CLASS_GRAPHS: Record<string, ClassGraph> = {
  "server/github/client.ts": {
    filePath: "server/github/client.ts",
    nodes: [
      {
        id: "GitHubClient",
        name: "GitHubClient",
        description: "Wraps GitHub REST with typed errors and rate limits.",
        filePath: "server/github/client.ts",
      },
      {
        id: "GitHubApiError",
        name: "GitHubApiError",
        description: "Structured API failure with status and rate metadata.",
        filePath: "server/github/errors.ts",
      },
    ],
    edges: [
      {
        id: "c1",
        source: "GitHubClient",
        target: "GitHubApiError",
        label: "throws",
      },
    ],
  },
};

const DEFAULT_CLASS_GRAPH: ClassGraph = {
  filePath: "selected-file.ts",
  nodes: [
    {
      id: "Placeholder",
      name: "Placeholder",
      description: "Class extraction stub — tree-sitter / Gemini in Phase 2.",
      filePath: "",
    },
  ],
  edges: [],
};

export function GraphWorkspace() {
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const treeEntries = useMemo(
    () =>
      PLACEHOLDER_FILE_GRAPH.nodes.map((n) => ({
        path: n.path,
        summary: n.summary,
      })),
    [],
  );

  const selectedNode = PLACEHOLDER_FILE_GRAPH.nodes.find(
    (n) => n.path === selectedPath,
  );

  const outgoingVerbs = selectedPath
    ? PLACEHOLDER_FILE_GRAPH.edges
        .filter((e) => e.source === selectedPath)
        .map((e) => e.verb)
    : [];

  const classGraph =
    (selectedPath && PLACEHOLDER_CLASS_GRAPHS[selectedPath]) ||
    (selectedPath
      ? { ...DEFAULT_CLASS_GRAPH, filePath: selectedPath }
      : DEFAULT_CLASS_GRAPH);

  const handleFileSelect = useCallback(async (filePath: string) => {
    setLoadingDetail(true);
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 280));
      setSelectedPath(filePath);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load class graph");
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  if (error) {
    return (
      <div className="repoviz-canvas min-h-screen flex flex-col">
        <TopBar />
        <GraphErrorState message={error} onRetry={() => setError(null)} />
      </div>
    );
  }

  return (
    <div className="repoviz-canvas min-h-screen flex flex-col">
      <TopBar variant="workspace" />

      <div className="flex flex-1 min-h-0 w-full">
        <div className="hidden lg:flex w-[250px] shrink-0 flex-col min-h-0 py-2">
          <FileTree
            entries={treeEntries}
            selectedPath={selectedPath}
            onSelect={handleFileSelect}
          />
        </div>

        <main className="flex flex-col flex-1 min-h-0 min-w-0 repoviz-frosted mx-2 my-2 rounded-panel overflow-hidden">
          <FilesGraphLayer
            graph={PLACEHOLDER_FILE_GRAPH}
            selectedPath={selectedPath}
            onSelectFile={handleFileSelect}
          />
          <ClassesGraphLayer
            graph={classGraph}
            visible={Boolean(selectedPath)}
          />
        </main>

        <div className="hidden md:flex w-[300px] shrink-0 flex-col min-h-0 py-2">
          <InspectorPanel
            title={selectedNode ? "File" : "Selection"}
            path={selectedPath ?? undefined}
            summary={selectedNode?.summary}
            layer={selectedPath ? "classes" : "files"}
            verbs={outgoingVerbs}
            loading={loadingDetail}
          />
        </div>
      </div>

      <BottomHud
        layerLabel={
          selectedPath
            ? "Layer 1 over Layer 2"
            : "Layer 1 · Files"
        }
        fileCount={PLACEHOLDER_FILE_GRAPH.nodes.length}
        classCount={classGraph.nodes.length}
      />
    </div>
  );
}