"use client";

import { useMemo } from "react";

import { AnalyzeLoadingScreen } from "@/components/graph/analyze-loading-screen";
import { AmbientSwirl } from "@/components/ui/ambient-swirl";
import type { FileGraph } from "@shared/types";

export function LoadingPreviewClient() {
  const fileGraph: FileGraph = useMemo(() => {
    const paths = [
      "src/App.tsx",
      "src/main.tsx",
      "src/components/Canvas.tsx",
      "src/hooks/useRepo.ts",
      "src/lib/api.ts",
      "src/routes/index.tsx",
      "src/store/graph.ts",
      "src/utils/layout.ts",
    ];
    const nodes = paths.map((path) => ({
      id: path,
      path,
      summary: "",
      metrics: "12 lines",
    }));
    const edges = [
      { id: "e1", source: "src/main.tsx", target: "src/App.tsx", verb: "imports" as const },
      { id: "e2", source: "src/App.tsx", target: "src/components/Canvas.tsx", verb: "imports" as const },
      { id: "e3", source: "src/hooks/useRepo.ts", target: "src/lib/api.ts", verb: "imports" as const },
    ];
    return { nodes, edges };
  }, []);

  const readyPaths = useMemo(
    () => new Set(["src/App.tsx", "src/main.tsx", "src/hooks/useRepo.ts"]),
    [],
  );

  const startedAt = Date.now() - 42_000;

  return (
    <div className="min-h-screen flex flex-col relative bg-[var(--bg-canvas)]">
      <AmbientSwirl vivid />
      <main className="relative z-[1] flex-1 min-h-0 m-2 rounded-2xl border border-[var(--border-panel)] overflow-hidden">
        <AnalyzeLoadingScreen
          progress={{
            type: "progress",
            stage: "summarize",
            message: "groq / gpt-oss-120b, batch 3/9",
            percent: 52,
            summaryProvider: "groq",
            summaryModel: "openai/gpt-oss-120b",
            batchIndex: 3,
            batchTotal: 9,
          }}
          fileGraph={fileGraph}
          fileGraphNodeCount={fileGraph.nodes.length}
          readyCount={readyPaths.size}
          readyPaths={readyPaths}
          startedAt={startedAt}
          lastEventAt={Date.now() - 2_500}
          currentFileLabel="useRepo.ts"
          partialNotice={null}
          layoutActive={false}
          selectedPath="src/App.tsx"
          onSelectFile={() => {}}
          onCancel={() => {}}
        />
      </main>
    </div>
  );
}