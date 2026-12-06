"use client";

import { useCallback, useMemo, useState } from "react";

import type { ClassGraph } from "@shared/types";

import { AnalyzeProgress } from "@/components/graph/analyze-progress";
import { BottomHud } from "@/components/layout/bottom-hud";
import { CollapsibleFileTree } from "@/components/layout/collapsible-file-tree";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { NoticesChip } from "@/components/layout/notices-chip";
import { RepoSelector } from "@/components/layout/repo-selector";
import { TopBarActions } from "@/components/layout/top-bar-actions";
import { AmbientSwirl } from "@/components/ui/ambient-swirl";
import { Logo } from "@/components/ui/logo";
import { useRepoAnalysis } from "@/hooks/use-repo-analysis";
import { collectWorkspaceNotices } from "@/lib/workspace-notices";

import { DualGraphLayer } from "./dual-graph-layer";
import { GraphEmptyPrompt } from "./graph-empty-prompt";
import { GraphErrorState } from "./graph-error-state";

function toRepoUrl(ownerRepo: string): string {
  const trimmed = ownerRepo.trim();
  if (trimmed.startsWith("http")) return trimmed;
  return `https://github.com/${trimmed.replace(/^\//, "")}`;
}

export function GraphWorkspace() {
  const analysis = useRepoAnalysis();
  const [repoInput, setRepoInput] = useState("");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [showAllEdges, setShowAllEdges] = useState(false);
  const [layoutRevision, setLayoutRevision] = useState(0);

  const bumpLayout = useCallback(() => {
    setLayoutRevision((n) => n + 1);
  }, []);

  const runAnalysis = useCallback(() => {
    const trimmed = repoInput.trim();
    if (!trimmed) return;
    setSelectedPath(null);
    void analysis.run(toRepoUrl(trimmed));
  }, [analysis, repoInput]);

  const dismissError = useCallback(() => {
    analysis.reset();
  }, [analysis]);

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

  const notices = useMemo(
    () =>
      collectWorkspaceNotices({
        warnings: analysis.warnings,
        geminiMode: meta?.geminiMode,
        githubAuth: meta?.githubAuth,
      }),
    [analysis.warnings, meta?.geminiMode, meta?.githubAuth],
  );

  const layoutKey = `${layoutRevision}-${selectedPath ?? "none"}`;

  const analyzing = analysis.phase.status === "loading";
  const isIdle = analysis.phase.status === "idle";
  const errorPhase = analysis.phase.status === "error" ? analysis.phase : null;

  const handleSelectPath = useCallback(
    (path: string) => {
      setSelectedPath(path);
      bumpLayout();
    },
    [bumpLayout],
  );

  const handleCloseInspector = useCallback(() => {
    setSelectedPath(null);
    bumpLayout();
  }, [bumpLayout]);

  return (
    <Shell>
      <WorkspaceHeader
        repoInput={repoInput}
        setRepoInput={setRepoInput}
        onAnalyze={runAnalysis}
        disabled={analyzing}
        notices={notices}
      />

      <div className="repoviz-canvas flex-1 min-h-0 flex flex-col relative">
        <div className="flex flex-1 min-h-0 w-full">
          <CollapsibleFileTree
            entries={treeEntries}
            selectedPath={selectedPath}
            onSelect={handleSelectPath}
            onLayoutChange={bumpLayout}
          />

          <main className="relative flex flex-col flex-1 min-h-0 min-w-0 my-2 mx-1">
            {isIdle && <GraphEmptyPrompt />}

            {analyzing && (
              <AnalyzeProgress
                progress={analysis.phase.status === "loading" ? analysis.phase.progress : null}
              />
            )}

            {errorPhase && (
              <GraphErrorState
                error={errorPhase.error}
                onRetry={runAnalysis}
                retryLabel="Try again"
                onDismiss={dismissError}
              />
            )}

            {analysis.phase.status === "success" && analysis.fileGraph.nodes.length > 0 && (
              <>
                <DualGraphLayer
                  fileGraph={analysis.fileGraph}
                  classGraph={classGraph}
                  selectedPath={selectedPath}
                  onSelectFile={handleSelectPath}
                  layoutKey={layoutKey}
                  showAllEdges={showAllEdges}
                  onShowAllEdgesChange={setShowAllEdges}
                />
                <BottomHud />
              </>
            )}

            {analysis.phase.status === "success" && analysis.fileGraph.nodes.length === 0 && (
              <GraphErrorState
                code="EMPTY_REPO"
                message="No analyzable source files found in this repository."
                onRetry={runAnalysis}
                onDismiss={dismissError}
              />
            )}
          </main>

          {selectedPath && (
            <div className="hidden md:flex w-[320px] shrink-0 flex-col min-h-0">
              <InspectorPanel
                path={selectedPath}
                category={selectedInspector?.category}
                summary={selectedInspector?.summary}
                bullets={selectedInspector?.bullets}
                connects={selectedInspector?.connects}
                codePreview={selectedInspector?.codePreview}
                loading={analyzing}
                onClose={handleCloseInspector}
              />
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[var(--text-primary)] relative">
      <AmbientSwirl vivid />
      <div className="relative z-[1] flex flex-col min-h-screen">{children}</div>
    </div>
  );
}

function WorkspaceHeader({
  repoInput,
  setRepoInput,
  onAnalyze,
  disabled,
  notices,
}: {
  repoInput: string;
  setRepoInput: (v: string) => void;
  onAnalyze: () => void;
  disabled?: boolean;
  notices: string[];
}) {
  return (
    <header className="repoviz-frosted relative z-30 rounded-none border-x-0 border-t-0 px-4 h-14 grid grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)_minmax(0,1fr)] items-center gap-3 shrink-0 overflow-visible">
      <div className="justify-self-start min-w-0 flex items-center gap-2">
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
        <NoticesChip notices={notices} />
        <TopBarActions />
      </div>
    </header>
  );
}