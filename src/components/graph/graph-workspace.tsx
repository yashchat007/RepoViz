"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import type { ClassGraph } from "@shared/types";

import { AnalyzeLoadingScreen } from "@/components/graph/analyze-loading-screen";
import { GraphFileSearch } from "@/components/graph/graph-file-search";
import { RepoOverviewPanel } from "@/components/layout/repo-overview-panel";
import { relationsForPath } from "@/lib/graph/file-relations";
import { BottomHud } from "@/components/layout/bottom-hud";
import { CollapsibleFileTree } from "@/components/layout/collapsible-file-tree";
import { InspectorPanel } from "@/components/layout/inspector-panel";
import { KeyboardShortcutsSheet } from "@/components/layout/keyboard-shortcuts-sheet";
import { NoticesChip } from "@/components/layout/notices-chip";
import { RepoSelector } from "@/components/layout/repo-selector";
import { TopBarActions } from "@/components/layout/top-bar-actions";
import { AmbientSwirl } from "@/components/ui/ambient-swirl";
import { Logo } from "@/components/ui/logo";
import { useRepoAnalysis } from "@/hooks/use-repo-analysis";
import { useResizableWidth } from "@/hooks/use-resizable-width";
import { useWorkspaceShortcuts } from "@/hooks/use-workspace-shortcuts";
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
  const repoInputRef = useRef<HTMLInputElement>(null);
  const [repoInput, setRepoInput] = useState("");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [showAllEdges, setShowAllEdges] = useState(false);
  const [layoutRevision, setLayoutRevision] = useState(0);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);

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
      if (analyzing && loadingMeta && !loadingMeta.readyPaths.has(path)) {
        return;
      }
      setSelectedPath(path);
      setInspectorOpen(true);
      bumpLayout();
    },
    [analyzing, bumpLayout, loadingMeta],
  );

  const handleCloseInspector = useCallback(() => {
    setSelectedPath(null);
    setInspectorOpen(false);
    bumpLayout();
  }, [bumpLayout]);

  useWorkspaceShortcuts({
    onFocusRepo: () => repoInputRef.current?.focus(),
    onToggleHelp: () => setShortcutsOpen((v) => !v),
    onEscape: () => {
      setShortcutsOpen(false);
      setMobileTreeOpen(false);
      if (selectedPath) handleCloseInspector();
    },
    onToggleFocusMode: () => setFocusMode((v) => !v),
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
    <Shell>
      <WorkspaceHeader
        repoInputRef={repoInputRef}
        repoInput={repoInput}
        setRepoInput={setRepoInput}
        onAnalyze={runAnalysis}
        disabled={analyzing}
        notices={notices}
        onCancel={analyzing ? analysis.cancel : undefined}
        onOpenTree={() => setMobileTreeOpen(true)}
        onOpenHelp={() => setShortcutsOpen(true)}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((v) => !v)}
      />

      <KeyboardShortcutsSheet
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <div className="repoviz-canvas flex-1 min-h-0 flex flex-col relative">
        <div className="flex flex-1 min-h-0 w-full">
          <CollapsibleFileTree
            entries={treeEntries}
            selectedPath={selectedPath}
            onSelect={handleSelectPath}
            onLayoutChange={bumpLayout}
            width={treeResize.width}
            onResizePointerDown={treeResize.onResizeHandlePointerDown}
            mobileOpen={mobileTreeOpen}
            onMobileClose={() => setMobileTreeOpen(false)}
            hidden={focusMode || isIdle}
          />

          <main className="relative flex flex-col flex-1 min-h-0 min-w-0 my-2 mx-1">
            {isIdle && <GraphEmptyPrompt onFocusRepo={() => repoInputRef.current?.focus()} />}

            {loadingPhase && loadingMeta && (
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
                <RepoOverviewPanel
                  overview={meta?.repoOverview}
                  owner={meta?.owner}
                  repo={meta?.repo}
                  className={selectedPath && inspectorOpen ? "max-md:hidden" : ""}
                />
                <GraphFileSearch
                  paths={searchPaths}
                  selectedPath={selectedPath}
                  onSelect={handleSelectPath}
                />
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

          {selectedPath && inspectorOpen && !focusMode && (
            <div className="pointer-events-none md:pointer-events-auto flex flex-col min-h-0 z-[6] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[min(70vh,32rem)] md:relative md:w-[min(100%,22rem)] md:shrink-0 md:my-2 md:mr-2">
              <InspectorPanel
                path={selectedPath}
                category={selectedInspector?.category}
                summary={
                  selectedInspector?.summary ??
                  (analyzing ? undefined : "No summary for this path.")
                }
                bullets={selectedInspector?.bullets}
                connects={
                  selectedInspector?.connects?.length
                    ? selectedInspector.connects
                    : selectedRelations.outgoing
                }
                usedBy={selectedRelations.incoming}
                codePreview={selectedInspector?.codePreview}
                loading={analyzing && !selectedInspector?.summary}
                onClose={handleCloseInspector}
                className="pointer-events-auto max-md:rounded-t-2xl max-md:rounded-b-none max-md:m-0 md:m-0"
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
  repoInputRef,
  repoInput,
  setRepoInput,
  onAnalyze,
  disabled,
  notices,
  onCancel,
  onOpenTree,
  onOpenHelp,
  focusMode,
  onToggleFocusMode,
}: {
  repoInputRef: React.RefObject<HTMLInputElement | null>;
  repoInput: string;
  setRepoInput: (v: string) => void;
  onAnalyze: () => void;
  disabled?: boolean;
  notices: string[];
  onCancel?: () => void;
  onOpenTree: () => void;
  onOpenHelp: () => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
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
        <button
          type="button"
          onClick={onToggleFocusMode}
          className="repoviz-icon-button hidden sm:inline-flex"
          aria-label={focusMode ? "Exit focus mode" : "Focus mode"}
          title={focusMode ? "Exit focus mode (f)" : "Focus mode (f)"}
        >
          {focusMode ? "◎" : "◉"}
        </button>
        <button
          type="button"
          onClick={onOpenHelp}
          className="repoviz-icon-button"
          aria-label="Keyboard shortcuts"
          title="Shortcuts (?)"
        >
          ?
        </button>
        <NoticesChip notices={notices} />
        <TopBarActions />
      </div>
    </header>
  );
}