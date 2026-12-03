"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { ClassGraph } from "@shared/types";

import { AnalyzeProgress } from "@/components/graph/analyze-progress";
import { ConfigNotice } from "@/components/graph/config-notice";
import { BottomHud } from "@/components/layout/bottom-hud";
import { FileTree } from "@/components/layout/file-tree";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { RepoSelector } from "@/components/layout/repo-selector";
import { TopBarActions } from "@/components/layout/top-bar-actions";
import { Logo } from "@/components/ui/logo";
import {
  DEFAULT_REPO_URL,
  useRepoAnalysis,
} from "@/hooks/use-repo-analysis";

import { DualGraphLayer } from "./dual-graph-layer";
import { GraphErrorState } from "./graph-error-state";

function ownerRepoFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
  } catch {
    /* ignore */
  }
  return "yashchat007/graphite";
}

function toRepoUrl(ownerRepo: string): string {
  const trimmed = ownerRepo.trim();
  if (trimmed.startsWith("http")) return trimmed;
  return `https://github.com/${trimmed.replace(/^\//, "")}`;
}

export function GraphWorkspace() {
  const analysis = useRepoAnalysis();
  const [repoInput, setRepoInput] = useState(ownerRepoFromUrl(DEFAULT_REPO_URL));
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  const runAnalysis = useCallback(() => {
    setSelectedPath(null);
    void analysis.run(toRepoUrl(repoInput));
  }, [analysis, repoInput]);

  useEffect(() => {
    void analysis.run(DEFAULT_REPO_URL);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const treeEntries = useMemo(
    () => analysis.treePaths.map((path) => ({ path })),
    [analysis.treePaths],
  );

  const selectedInspector = selectedPath
    ? analysis.inspectors[selectedPath]
    : undefined;

  const classGraph: ClassGraph =
    (selectedPath && analysis.classGraphs[selectedPath]) || {
      filePath: selectedPath ?? "",
      nodes: [],
      edges: [],
    };

  const meta = analysis.phase.status === "success" ? analysis.phase.data.meta : undefined;

  if (analysis.phase.status === "error") {
    return (
      <div className="repoviz-canvas min-h-screen flex flex-col">
        <WorkspaceHeader
          repoInput={repoInput}
          setRepoInput={setRepoInput}
          onAnalyze={runAnalysis}
        />
        <GraphErrorState message={analysis.phase.error.message} onRetry={runAnalysis} />
      </div>
    );
  }

  return (
    <div className="repoviz-canvas min-h-screen flex flex-col relative">
      <WorkspaceHeader
        repoInput={repoInput}
        setRepoInput={setRepoInput}
        onAnalyze={runAnalysis}
      />

      <ConfigNotice
        warnings={analysis.warnings}
        geminiMode={meta?.geminiMode}
        githubAuth={meta?.githubAuth}
      />

      <div className="flex flex-1 min-h-0 w-full">
        <div className="hidden lg:flex w-[220px] shrink-0 flex-col min-h-0">
          <FileTree
            entries={treeEntries}
            selectedPath={selectedPath}
            onSelect={setSelectedPath}
          />
        </div>

        <main className="relative flex flex-col flex-1 min-h-0 min-w-0 my-2 mx-1">
          {(analysis.phase.status === "loading" || analysis.phase.status === "idle") && (
            <AnalyzeProgress
              progress={analysis.phase.status === "loading" ? analysis.phase.progress : null}
            />
          )}

          {analysis.phase.status === "success" && analysis.fileGraph.nodes.length > 0 && (
            <>
              <DualGraphLayer
                fileGraph={analysis.fileGraph}
                classGraph={classGraph}
                selectedPath={selectedPath}
                onSelectFile={setSelectedPath}
              />
              <BottomHud />
            </>
          )}

          {analysis.phase.status === "success" && analysis.fileGraph.nodes.length === 0 && (
            <GraphErrorState
              message="No analyzable source files found in this repository."
              onRetry={runAnalysis}
            />
          )}
        </main>

        <div className="hidden md:flex w-[320px] shrink-0 flex-col min-h-0">
          <InspectorPanel
            path={selectedPath}
            category={selectedInspector?.category}
            summary={selectedInspector?.summary}
            bullets={selectedInspector?.bullets}
            connects={selectedInspector?.connects}
            codePreview={selectedInspector?.codePreview}
            loading={analysis.phase.status === "loading"}
            onClose={() => setSelectedPath(null)}
          />
        </div>
      </div>
    </div>
  );
}

function WorkspaceHeader({
  repoInput,
  setRepoInput,
  onAnalyze,
}: {
  repoInput: string;
  setRepoInput: (v: string) => void;
  onAnalyze: () => void;
}) {
  return (
    <header className="repoviz-frosted rounded-none border-x-0 border-t-0 px-4 h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-4 shrink-0 z-10">
      <div className="justify-self-start">
        <Logo href="/app/graph" />
      </div>
      <RepoSelector value={repoInput} onChange={setRepoInput} onSubmit={onAnalyze} />
      <div className="justify-self-end flex items-center gap-2.5">
        <TopBarActions />
      </div>
    </header>
  );
}