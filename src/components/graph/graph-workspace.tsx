"use client";

import { useCallback, useMemo, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { BottomHud } from "@/components/layout/bottom-hud";
import { FileTree } from "@/components/layout/file-tree";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { TopBar } from "@/components/layout/top-bar";

import { DualGraphLayer } from "./dual-graph-layer";
import { GraphErrorState } from "./graph-error-state";

const PLACEHOLDER_FILE_GRAPH: FileGraph = {
  nodes: [
    {
      id: "src/App.tsx",
      path: "src/App.tsx",
      category: "UI",
      metrics: "5 imports · 142 lines",
      summary: "Main React shell, routes, and global styles.",
    },
    {
      id: "src/api.ts",
      path: "src/api.ts",
      category: "API",
      metrics: "2 imports · 98 lines",
      summary: "HTTP helpers for the backend.",
    },
    {
      id: "src/auth.ts",
      path: "src/auth.ts",
      category: "AUTH",
      metrics: "3 imports · 76 lines",
      summary: "Session and token helpers.",
    },
    {
      id: "src/store.ts",
      path: "src/store.ts",
      category: "STATE",
      metrics: "4 imports · 203 lines",
      summary:
        "Central task list store backed by Zustand-style state; loads and saves through the API.",
    },
    {
      id: "api/db.ts",
      path: "api/db.ts",
      category: "DB",
      metrics: "1 import · 54 lines",
      summary: "Database adapter for server routes.",
    },
  ],
  edges: [
    { id: "e1", source: "src/App.tsx", target: "src/store.ts", verb: "renders" },
    { id: "e2", source: "src/store.ts", target: "src/api.ts", verb: "fetches" },
    { id: "e3", source: "src/store.ts", target: "src/auth.ts", verb: "authorizes" },
    { id: "e4", source: "src/api.ts", target: "api/db.ts", verb: "fetches" },
  ],
};

const PLACEHOLDER_CLASS_GRAPHS: Record<string, ClassGraph> = {
  "src/store.ts": {
    filePath: "src/store.ts",
    nodes: [
      {
        id: "TaskStore",
        name: "TaskStore",
        description: "Holds tasks in memory.",
        filePath: "src/store.ts",
      },
      {
        id: "AuthService",
        name: "AuthService",
        description: "Checks session before mutations.",
        filePath: "src/auth.ts",
      },
      {
        id: "TaskRepository",
        name: "TaskRepository",
        description: "Persists tasks via API.",
        filePath: "src/api.ts",
      },
    ],
    edges: [
      { id: "c1", source: "TaskStore", target: "AuthService", label: "calls" },
      { id: "c2", source: "TaskStore", target: "TaskRepository", label: "calls" },
    ],
  },
};

const INSPECTOR_COPY: Record<
  string,
  {
    bullets: string[];
    connects: { label: string; detail: string }[];
    codePreview: string;
  }
> = {
  "src/store.ts": {
    bullets: [
      "Holds the task list in memory",
      "Loads tasks on mount",
      "Adds and removes tasks through the API",
    ],
    connects: [
      { label: "src/api.ts", detail: "fetches tasks" },
      { label: "src/auth.ts", detail: "checks session" },
    ],
    codePreview: `async loadTasks() {
  const res = await fetch('/api/tasks');
  const data = await res.json();
  set({ tasks: data });
}`,
  },
};

export function GraphWorkspace() {
  const [selectedPath, setSelectedPath] = useState<string | null>("src/store.ts");
  const [error, setError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const treeEntries = useMemo(
    () => PLACEHOLDER_FILE_GRAPH.nodes.map((n) => ({ path: n.path })),
    [],
  );

  const selectedNode = PLACEHOLDER_FILE_GRAPH.nodes.find(
    (n) => n.path === selectedPath,
  );

  const classGraph: ClassGraph =
    (selectedPath && PLACEHOLDER_CLASS_GRAPHS[selectedPath]) || {
      filePath: selectedPath ?? "",
      nodes: [],
      edges: [],
    };

  const inspectorExtra = selectedPath ? INSPECTOR_COPY[selectedPath] : undefined;

  const handleFileSelect = useCallback(async (filePath: string) => {
    setLoadingDetail(true);
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 200));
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
    <div className="repoviz-canvas min-h-screen flex flex-col relative">
      <TopBar variant="workspace" />

      <div className="flex flex-1 min-h-0 w-full">
        <div className="hidden lg:flex w-[220px] shrink-0 flex-col min-h-0">
          <FileTree
            entries={treeEntries}
            selectedPath={selectedPath}
            onSelect={handleFileSelect}
          />
        </div>

        <main className="relative flex flex-col flex-1 min-h-0 min-w-0 my-2 mx-1">
          <DualGraphLayer
            fileGraph={PLACEHOLDER_FILE_GRAPH}
            classGraph={classGraph}
            selectedPath={selectedPath}
            onSelectFile={handleFileSelect}
          />
          <BottomHud />
        </main>

        <div className="hidden md:flex w-[320px] shrink-0 flex-col min-h-0">
          <InspectorPanel
            path={selectedPath}
            category={selectedNode?.category}
            summary={selectedNode?.summary}
            bullets={inspectorExtra?.bullets}
            connects={inspectorExtra?.connects}
            codePreview={inspectorExtra?.codePreview}
            loading={loadingDetail}
            onClose={() => setSelectedPath(null)}
          />
        </div>
      </div>
    </div>
  );
}