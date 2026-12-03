"use client";

import { useAuth } from "@clerk/nextjs";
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
  const { isLoaded } = useAuth();
  const analysis = useRepoAnalysis();
  const [repoInput, setRepoInput] = useState(ownerRepoFromUrl(DEFAULT_REPO_URL));
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  const runAnalysis = useCallback(() => {
    setSelectedPath(null);
    void analysis.run(toRepoUrl(repoInput));
  }, [analysis, repoInput]);

  const runInitialAnalysis = analysis.run;

  useEffect(() => {
    if (!isLoaded) return;
    void runInitialAnalysis(DEFAULT_REPO_URL);
  }, [isLoaded, runInitialAnalysis]);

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

  const analyzing =
    analysis.phase.status === "loading" || analysis.phase.status === "idle";

  if (analysis.phase.status === "error") {
    return (
      <Shell>
        <WorkspaceHeader
          repoInput={repoInput}
          setRepoInput={setRepoInput}
          onAnalyze={runAnalysis}
          disabled={analyzing}
        />
        <div className="repoviz-canvas flex-1 min-h-0 flex flex-col">
          <GraphErrorState error={analysis.phase.error} onRetry={runAnalysis} />
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <WorkspaceHeader
        repoInput={repoInput}
        setRepoInput={setRepoInput}
        onAnalyze={runAnalysis}
        disabled={analyzing}
      />

      <div className="repoviz-canvas flex-1 min-h-0 flex flex-col relative">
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
              retryLabel="Dismiss"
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
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {children}
    </div>
  );
}

function WorkspaceHeader({
  repoInput,
  setRepoInput,
  onAnalyze,
  disabled,
}: {
  repoInput: string;
  setRepoInput: (v: string) => void;
  onAnalyze: () => void;
  disabled?: boolean;
}) {
  return (
    <header className="repoviz-frosted relative z-30 rounded-none border-x-0 border-t-0 px-4 h-14 grid grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)_minmax(0,1fr)] items-center gap-3 shrink-0">
      <div className="justify-self-start min-w-0">
        <Logo href="/app/graph" />
      </div>
      <div className="w-full min-w-0 justify-self-center px-1">
        <RepoSelector
          value={repoInput}
          onChange={setRepoInput}
          onSubmit={onAnalyze}
          disabled={disabled}
        />
      </div>
      <div className="justify-self-end flex items-center gap-2.5 min-w-0">
        <TopBarActions />
      </div>
    </header>
  );
}