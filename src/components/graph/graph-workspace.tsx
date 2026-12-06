"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useRef, useState } from "react";

import type { ClassGraph } from "@shared/types";

import { relationsForPath } from "@/lib/graph/file-relations";
import { CollapsibleFileTree } from "@/components/layout/collapsible-file-tree";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { NoticesChip } from "@/components/layout/notices-chip";
import { RepoSelector } from "@/components/layout/repo-selector";
import { TopBarActions } from "@/components/layout/top-bar-actions";
import { Logo } from "@/components/ui/logo";
import { PanelErrorBoundary } from "@/components/ui/panel-error-boundary";
import { useRepoAnalysis } from "@/hooks/use-repo-analysis";
import { useResizableWidth } from "@/hooks/use-resizable-width";
import { useWorkspaceShortcuts } from "@/hooks/use-workspace-shortcuts";
import { CoverageLine } from "@/components/layout/coverage-line";
import { collectWorkspaceNotices } from "@/lib/workspace-notices";

import { GraphEmptyPrompt } from "./graph-empty-prompt";
import { GraphErrorState } from "./graph-error-state";
import { GraphFileSearch } from "./graph-file-search";

const DualGraphLayer = dynamic(
  () => import("./dual-graph-layer").then((m) => ({ default: m.DualGraphLayer })),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 min-h-[12rem] repoviz-frosted m-1 rounded-2xl border border-[var(--border-panel)] animate-pulse" />
    ),
  },
);

const AnalyzeLoadingScreen = dynamic(
  () =>
    import("./analyze-loading-screen").then((m) => ({
      default: m.AnalyzeLoadingScreen,
    })),
  { ssr: false },
);

const RepoOverviewPanel = dynamic(
  () =>
    import("@/components/layout/repo-overview-panel").then((m) => ({
      default: m.RepoOverviewPanel,
    })),
  { ssr: false },
);

function toRepoUrl(ownerRepo: string): string {
  const trimmed = ownerRepo.trim();
  if (trimmed.startsWith("http")) return trimmed;
  return `https://github.com/${trimmed.replace(/^\//, "")}`;
}

export function GraphWorkspace() {
  const analysis = useRepoAnalysis();
  const repoInputRef = useRef<HTMLInputElement>(null);
  const [repoInput, setRepoInput] = useState("");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [showAllEdges, setShowAllEdges] = useState(false);
  const [layoutRevision, setLayoutRevision] = useState(0);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);
  const [summarizeBusy, setSummarizeBusy] = useState(false);

  const treeResize = useResizableWidth("repoviz-tree-width", 232, 180, 360);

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

  const selectedRelations = useMemo(() => {
    if (!selectedPath) return { outgoing: [], incoming: [] };
    return relationsForPath(selectedPath, analysis.fileGraph);
  }, [analysis.fileGraph, selectedPath]);

  const classGraph: ClassGraph =
    (selectedPath && analysis.classGraphs[selectedPath]) || {
      filePath: selectedPath ?? "",
      nodes: [],
      edges: [],
    };

  const meta = analysis.phase.status === "success" ? analysis.phase.data.meta : undefined;
  const loadingPhase =
    analysis.phase.status === "loading" ? analysis.phase : null;
  const loadingMeta = loadingPhase?.meta ?? null;

  const notices = useMemo(() => {
    const base = collectWorkspaceNotices({
      warnings: analysis.warnings,
      geminiMode: meta?.geminiMode,
      githubAuth: meta?.githubAuth,
    });
    if (loadingMeta?.partialNotice && !base.includes(loadingMeta.partialNotice)) {
      return [...base, loadingMeta.partialNotice];
    }
    return base;
  }, [analysis.warnings, loadingMeta?.partialNotice, meta?.geminiMode, meta?.githubAuth]);

  const layoutKey = `${layoutRevision}-${selectedPath ?? "none"}`;

  const analyzing = analysis.phase.status === "loading";
  const isIdle = analysis.phase.status === "idle";
  const errorPhase = analysis.phase.status === "error" ? analysis.phase : null;
  const hasGraph =
    analysis.phase.status === "success" && analysis.fileGraph.nodes.length > 0;

  const handleSelectPath = useCallback(
    (path: string) => {
      setSelectedPath(path);
      bumpLayout();
    },
    [bumpLayout],
  );

  const liveCoverage = useMemo(() => {
    const base = meta?.coverage;
    if (!base) return null;
    let summarized = Object.values(analysis.inspectors).filter((i) => i.summarized).length;
    if (summarized === 0 && analysis.fileGraph.nodes.length > 0) {
      summarized = analysis.fileGraph.nodes.filter(
        (n) => n.summarized === true || Boolean(n.summary?.trim()),
      ).length;
    }
    return { mapped: base.mapped, summarized };
  }, [analysis.fileGraph.nodes, analysis.inspectors, meta?.coverage]);

  const handleSummarizeFile = useCallback(async () => {
    if (!selectedPath) return;
    setSummarizeBusy(true);
    try {
      await analysis.summarizeFile(selectedPath);
    } finally {
      setSummarizeBusy(false);
    }
  }, [analysis, selectedPath]);

  const handleCloseInspector = useCallback(() => {
    setSelectedPath(null);
    bumpLayout();
  }, [bumpLayout]);

  useWorkspaceShortcuts({
    onFocusRepo: () => repoInputRef.current?.focus(),
    onEscape: () => {
      setMobileTreeOpen(false);
      if (selectedPath) handleCloseInspector();
    },
  });

  const readyCount = loadingMeta?.readyPaths.size ?? 0;
  const searchPaths = useMemo(
    () =>
      hasGraph
        ? analysis.fileGraph.nodes.map((n) => n.path)
        : analysis.treePaths,
    [analysis.fileGraph.nodes, analysis.treePaths, hasGraph],
  );

  return (
    <div className="h-dvh max-h-dvh overflow-hidden flex flex-col bg-transparent text-[var(--text-primary)] relative">
      <WorkspaceHeader
        repoInputRef={repoInputRef}
        repoInput={repoInput}
        setRepoInput={setRepoInput}
        onAnalyze={runAnalysis}
        disabled={analyzing}
        notices={notices}
        coverage={liveCoverage}
        analyzing={analyzing}
        onCancel={analyzing ? analysis.cancel : undefined}
        onOpenTree={() => setMobileTreeOpen(true)}
      />

      <div className="repoviz-canvas flex-1 min-h-0 flex flex-col relative z-[1] overflow-hidden">
        <div className="flex flex-1 min-h-0 h-full w-full overflow-hidden">
          <PanelErrorBoundary name="File tree" compact>
            <CollapsibleFileTree
              entries={treeEntries}
              selectedPath={selectedPath}
              onSelect={handleSelectPath}
              onLayoutChange={bumpLayout}
              width={treeResize.width}
              onResizePointerDown={treeResize.onResizeHandlePointerDown}
              mobileOpen={mobileTreeOpen}
              onMobileClose={() => setMobileTreeOpen(false)}
              hidden={isIdle}
            />
          </PanelErrorBoundary>

          <main className="relative flex flex-col flex-1 min-h-0 min-w-0 my-2 mx-1 overflow-hidden">
            {isIdle && <GraphEmptyPrompt onFocusRepo={() => repoInputRef.current?.focus()} />}

            {loadingPhase && loadingMeta && (
              <PanelErrorBoundary name="Loading progress">
                <AnalyzeLoadingScreen
                  progress={loadingPhase.progress}
                  fileGraph={analysis.fileGraph}
                  fileGraphNodeCount={analysis.fileGraph.nodes.length}
                  readyCount={readyCount}
                  readyPaths={loadingMeta.readyPaths}
                  startedAt={loadingMeta.startedAt}
                  lastEventAt={loadingMeta.lastEventAt}
                  currentFileLabel={loadingMeta.currentFileLabel}
                  partialNotice={loadingMeta.partialNotice}
                  layoutActive={loadingMeta.layoutActive}
                  selectedPath={selectedPath}
                  onSelectFile={handleSelectPath}
                  onCancel={analysis.cancel}
                  finishing={loadingMeta.finishing}
                />
              </PanelErrorBoundary>
            )}

            {errorPhase && (
              <GraphErrorState
                error={errorPhase.error}
                onRetry={runAnalysis}
                retryLabel="Try again"
                onDismiss={dismissError}
              />
            )}

            {hasGraph && (
              <>
                <PanelErrorBoundary name="Repo overview" compact>
                  <RepoOverviewPanel
                    overview={meta?.repoOverview}
                    owner={meta?.owner}
                    repo={meta?.repo}
                    className={selectedPath ? "max-md:hidden" : ""}
                  />
                </PanelErrorBoundary>
                <PanelErrorBoundary name="File search" compact>
                  <GraphFileSearch
                    paths={searchPaths}
                    selectedPath={selectedPath}
                    onSelect={handleSelectPath}
                  />
                </PanelErrorBoundary>
                <div className="flex flex-1 min-h-0 min-w-0 flex-col">
                  <PanelErrorBoundary name="Graph">
                    <DualGraphLayer
                      fileGraph={analysis.fileGraph}
                      classGraph={classGraph}
                      selectedPath={selectedPath}
                      onSelectFile={handleSelectPath}
                      layoutKey={layoutKey}
                      showAllEdges={showAllEdges}
                      onShowAllEdgesChange={setShowAllEdges}
                      coverage={liveCoverage}
                    />
                  </PanelErrorBoundary>
                </div>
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
            <PanelErrorBoundary name="Inspector">
              <div className="pointer-events-none md:pointer-events-auto flex flex-col h-full min-h-0 max-h-full overflow-hidden z-[6] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[min(65vh,28rem)] md:relative md:w-[min(100%,22rem)] md:shrink-0 md:my-2 md:mr-2">
                <InspectorPanel
                  path={selectedPath}
                  category={selectedInspector?.category}
                  summary={selectedInspector?.summary}
                  bullets={selectedInspector?.bullets}
                  metrics={selectedInspector?.metrics}
                  connects={selectedRelations.outgoing}
                  usedBy={selectedRelations.incoming}
                  externalImports={
                    selectedInspector?.connects
                      ?.filter((c) => c.external)
                      .map((c) => ({ label: c.label, detail: c.detail })) ?? []
                  }
                  codePreview={selectedInspector?.codePreview}
                  summarized={selectedInspector?.summarized ?? true}
                  notSummarizedReason={selectedInspector?.notSummarizedReason}
                  onSummarize={
                    hasGraph && selectedInspector?.summarized === false
                      ? handleSummarizeFile
                      : undefined
                  }
                  summarizeBusy={summarizeBusy}
                  loading={analyzing && !selectedInspector}
                  onClose={handleCloseInspector}
                  className="pointer-events-auto max-md:rounded-t-2xl max-md:rounded-b-none max-md:m-0 md:m-0"
                />
              </div>
            </PanelErrorBoundary>
          )}
        </div>
      </div>
    </div>
  );
}

function WorkspaceHeader({
  repoInputRef,
  repoInput,
  setRepoInput,
  onAnalyze,
  disabled,
  notices,
  coverage,
  analyzing,
  onCancel,
  onOpenTree,
}: {
  repoInputRef: React.RefObject<HTMLInputElement | null>;
  repoInput: string;
  setRepoInput: (v: string) => void;
  onAnalyze: () => void;
  disabled?: boolean;
  notices: string[];
  coverage?: { mapped: number; summarized: number } | null;
  analyzing?: boolean;
  onCancel?: () => void;
  onOpenTree: () => void;
}) {
  return (
    <header className="repoviz-frosted relative z-30 rounded-none border-x-0 border-t-0 px-3 sm:px-4 h-14 flex items-center gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <Logo href="/app/graph" />
        <button
          type="button"
          className="lg:hidden repoviz-icon-button"
          onClick={onOpenTree}
          aria-label="Open file tree"
          title="Files"
        >
          ☰
        </button>
      </div>
      <div className="flex-1 min-w-0 flex justify-center px-1">
        <RepoSelector
          ref={repoInputRef}
          value={repoInput}
          onChange={setRepoInput}
          onSubmit={onAnalyze}
          disabled={disabled}
        />
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onCancel && (
          <button type="button" onClick={onCancel} className="repoviz-ghost-button md:hidden">
            Cancel
          </button>
        )}
        <CoverageLine coverage={coverage} loading={analyzing} className="hidden md:inline" />
        <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)]" title="Press / to focus repo">
          /
        </span>
        <PanelErrorBoundary name="Notices" compact>
          <NoticesChip notices={notices} />
        </PanelErrorBoundary>
        <TopBarActions />
      </div>
    </header>
  );
}