"use client";

import { useMemo, useState } from "react";

import { DualGraphLayer } from "@/components/graph/dual-graph-layer";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { RepoOverviewPanel } from "@/components/layout/repo-overview-panel";
import { AmbientSwirl } from "@/components/ui/ambient-swirl";
import { relationsForPath } from "@/lib/graph/file-relations";
import type { ClassGraph, FileGraph } from "@shared/types";

const DEMO_GRAPH: FileGraph = {
  nodes: [
    { id: "src/App.tsx", path: "src/App.tsx", summary: "Root React app shell", category: "UI" },
    { id: "src/main.tsx", path: "src/main.tsx", summary: "Entry mount", category: "UI" },
    {
      id: "src/components/UndoToast.tsx",
      path: "src/components/UndoToast.tsx",
      summary: "Toast UI",
      category: "UI",
    },
    {
      id: "src/auth/ClerkAuthGate.tsx",
      path: "src/auth/ClerkAuthGate.tsx",
      summary: "Auth gate",
      category: "AUTH",
    },
    {
      id: "server/redis.ts",
      path: "server/redis.ts",
      summary: "Redis client",
      category: "DB",
    },
    {
      id: "server/handlers/sync.ts",
      path: "server/handlers/sync.ts",
      summary: "Sync handler",
      category: "API",
    },
  ],
  edges: [
    { id: "e1", source: "src/main.tsx", target: "src/App.tsx", verb: "imports" },
    { id: "e2", source: "src/App.tsx", target: "src/components/UndoToast.tsx", verb: "imports" },
    { id: "e3", source: "src/App.tsx", target: "src/auth/ClerkAuthGate.tsx", verb: "imports" },
    {
      id: "e4",
      source: "server/handlers/sync.ts",
      target: "server/redis.ts",
      verb: "calls",
    },
    {
      id: "e5",
      source: "src/App.tsx",
      target: "server/handlers/sync.ts",
      verb: "fetches",
    },
  ],
};

export function GraphDemoClient() {
  const [selected, setSelected] = useState("src/App.tsx");
  const [showAllEdges, setShowAllEdges] = useState(true);

  const relations = useMemo(
    () => relationsForPath(selected, DEMO_GRAPH),
    [selected],
  );

  const classGraph: ClassGraph = { filePath: selected, nodes: [], edges: [] };

  return (
    <div className="min-h-screen flex flex-col relative bg-[var(--bg-canvas)]">
      <AmbientSwirl />
      <div className="relative z-[1] flex flex-1 min-h-0 p-2 gap-2">
        <main className="flex-1 min-h-0 rounded-2xl border border-[var(--border-panel)] overflow-hidden flex flex-col">
          <RepoOverviewPanel
            owner="yashchat007"
            repo="graphite"
            overview={{
              summary:
                "Graphite is a collaborative document app. The UI boots from main.tsx into App.tsx, which wires auth, feedback toasts, and API sync handlers that talk to Redis on the server.",
              bullets: [
                "src/App.tsx — ui entry shell",
                "src/auth/ClerkAuthGate.tsx — auth",
                "server/handlers/sync.ts — api",
              ],
            }}
          />
          <DualGraphLayer
            fileGraph={DEMO_GRAPH}
            classGraph={classGraph}
            selectedPath={selected}
            onSelectFile={setSelected}
            layoutKey="demo"
            showAllEdges={showAllEdges}
            onShowAllEdgesChange={setShowAllEdges}
          />
        </main>
        <div className="w-[320px] shrink-0">
          <InspectorPanel
            path={selected}
            summary={DEMO_GRAPH.nodes.find((n) => n.path === selected)?.summary}
            bullets={["Demo inspector copy for screenshot QA"]}
            connects={relations.outgoing}
            usedBy={relations.incoming}
            codePreview={"export function App() { /* … */ }"}
            onClose={() => setSelected("")}
          />
        </div>
      </div>
    </div>
  );
}