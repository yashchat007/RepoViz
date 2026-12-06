"use client";

import {
  type Edge,
  type Node,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { useDualGraphLayout } from "@/hooks/use-dual-graph-layout";
import { usePrefersReducedMotion } from "@/hooks/use-page-visible";
import {
  maxHandlesForNode,
  routeFileEdges,
} from "@/lib/graph/assign-edge-handles";
import { filterIntraClusterEdges } from "@/lib/graph/cluster-edge-display";
import { paintFileEdge } from "@/lib/graph/edge-paint";
import {
  FILE_NODE_HEIGHT,
  FILE_NODE_WIDTH,
  READABLE_MIN_ZOOM,
} from "@/lib/graph-layout/file-node-chrome";
import {
  filterFileGraphForView,
} from "@/lib/graph-layout/file-visibility";

import { CoverageLine } from "@/components/layout/coverage-line";

import { EdgeLegend } from "./edge-legend";
import { DashedEdge } from "./edges/dashed-edge";
import { FlowEdge } from "./edges/flow-edge";
import { GraphEdgeMarkers } from "./edges/graph-edge-markers";
import { ClassNode } from "./nodes/class-node";
import { ClusterNode } from "./nodes/cluster-node";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode, class: ClassNode, cluster: ClusterNode };
const edgeTypes = { flow: FlowEdge, dashed: DashedEdge };

interface DualGraphLayerProps {
  fileGraph: FileGraph;
  classGraph: ClassGraph;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  layoutKey: string;
  showAllEdges: boolean;
  onShowAllEdgesChange: (value: boolean) => void;
  coverage?: { mapped: number; summarized: number } | null;
}

function DualGraphInner({
  fileGraph,
  classGraph,
  selectedPath,
  onSelectFile,
  layoutKey,
  showAllEdges,
  onShowAllEdgesChange,
  coverage,
}: DualGraphLayerProps) {
  const flowRootRef = useRef<HTMLDivElement>(null);
  const { fitView, fitBounds } = useReactFlow();
  const reducedMotion = usePrefersReducedMotion();
  const hoverRef = useRef<string | null>(null);
  const [hoverTick, setHoverTick] = useState(0);
  const [focusLocked, setFocusLocked] = useState(false);
  const [showTooling, setShowTooling] = useState(false);

  const hoverDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bumpHover = useCallback((id: string | null) => {
    if (hoverDebounceRef.current) {
      clearTimeout(hoverDebounceRef.current);
      hoverDebounceRef.current = null;
    }
    if (id === null) {
      hoverRef.current = null;
      setHoverTick((t) => t + 1);
      return;
    }
    hoverDebounceRef.current = setTimeout(() => {
      hoverRef.current = id;
      setHoverTick((t) => t + 1);
    }, 45);
  }, []);

  const { nodes: visibleNodes, edges: visibleEdges, toolingCount, visibleIds } = useMemo(
    () => filterFileGraphForView(fileGraph, showTooling),
    [fileGraph, showTooling],
  );

  const routedEdges = useMemo(() => routeFileEdges(visibleEdges), [visibleEdges]);

  const handleCounts = useMemo(() => {
    const map = new Map<string, { in: number; out: number }>();
    for (const n of visibleNodes) {
      map.set(n.id, maxHandlesForNode(n.id, routedEdges));
    }
    return map;
  }, [routedEdges, visibleNodes]);

  const viewGraph: FileGraph = useMemo(
    () => ({ nodes: visibleNodes, edges: visibleEdges }),
    [visibleEdges, visibleNodes],
  );

  const { layout, computing } = useDualGraphLayout(
    viewGraph,
    classGraph,
    selectedPath,
    showTooling,
  );

  const onSelectStable = useCallback(
    (path: string) => {
      onSelectFile(path);
      setFocusLocked(true);
    },
    [onSelectFile],
  );

  const focusHighlightIds = useMemo(() => {
    void hoverTick;
    const focus = hoverRef.current ?? selectedPath;
    if (!focus) return null;
    const ids = new Set<string>([focus]);
    for (const e of routedEdges) {
      if (e.source === focus) ids.add(e.target);
      if (e.target === focus) ids.add(e.source);
    }
    return ids;
  }, [hoverTick, routedEdges, selectedPath]);

  const nodes: Node[] = useMemo(() => {
    if (!layout) return [];

    const clusterNodes: Node[] = [...layout.file.clusterBounds.entries()].map(
      ([id, bounds]) => ({
        id,
        type: "cluster",
        position: { x: bounds.x, y: bounds.y },
        data: { label: bounds.label, muted: id.includes("tooling-hidden") },
        style: { width: bounds.width, height: bounds.height },
        selectable: false,
        draggable: false,
        zIndex: -1,
      }),
    );

    const fileNodes: Node[] = [];
    for (const n of visibleNodes) {
      const pos = layout.file.positions.get(n.id);
      if (!pos) continue;
      const handles = handleCounts.get(n.id) ?? { in: 1, out: 1 };
      fileNodes.push({
        id: n.id,
        type: "file",
        position: pos,
        data: {
          path: n.path,
          category: n.category,
          summary: n.summary,
          metrics: n.metrics,
          summarized: n.summarized,
          selected: selectedPath === n.path,
          dimmed: Boolean(focusHighlightIds && !focusHighlightIds.has(n.id)),
          ready: true,
          inHandleCount: handles.in,
          outHandleCount: handles.out,
          onSelect: onSelectStable,
        },
        zIndex: 1,
      });
    }

    const classNodes: Node[] =
      layout.classLayer?.positions.size && classGraph.nodes.length
        ? classGraph.nodes.map((n) => ({
            id: `class-${n.id}`,
            type: "class",
            position: layout.classLayer!.positions.get(`class-${n.id}`) ?? { x: 0, y: 0 },
            data: { name: n.name },
            zIndex: 2,
          }))
        : [];

    return [...clusterNodes, ...fileNodes, ...classNodes];
  }, [
    classGraph.nodes,
    handleCounts,
    layout,
    onSelectStable,
    selectedPath,
    focusHighlightIds,
    visibleNodes,
  ]);

  const edges: Edge[] = useMemo(() => {
    void hoverTick;
    const focus = hoverRef.current ?? selectedPath;
    const clusterMode = !focus && !showAllEdges;
    const nodeClusterKey = layout?.file.nodeClusterKey;

    const routedForPaint =
      clusterMode && nodeClusterKey
        ? filterIntraClusterEdges(routedEdges, nodeClusterKey)
        : routedEdges;

    const fileEdges = routedForPaint.flatMap((e) => {
        const paint = paintFileEdge(e, focus, showAllEdges, visibleIds, focusLocked);
        if (paint.hidden) return [];
        return [{
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle,
          targetHandle: e.targetHandle,
          type: "flow",
          style: { opacity: paint.opacity },
          data: {
            verb: e.verb,
            sourcePath: e.source,
            targetPath: e.target,
            showLabel: paint.showLabel,
            bright: paint.bright,
            dimmed: paint.dimmed,
            direction: paint.direction,
            curvatureIndex: e.curvatureIndex,
            parallelCount: e.parallelCount,
            pulseSelected: paint.pulseSelected,
          thin: paint.thin,
        },
        }];
      });

  const bundleEdges: Edge[] =
    clusterMode && layout?.file.bundleEdges
      ? layout.file.bundleEdges.map((b) => {
          const paint = paintFileEdge(
            {
              id: b.id,
              source: b.source,
              target: b.target,
              verb: "imports",
              sourceHandle: "out-0",
              targetHandle: "in-0",
              curvatureIndex: 0,
              parallelCount: 1,
            },
            focus,
            showAllEdges,
            visibleIds,
            focusLocked,
            { bundled: true },
          );
          return {
            id: b.id,
            source: b.source,
            target: b.target,
            sourceHandle: "out-0",
            targetHandle: "in-0",
            type: "flow",
            style: { opacity: paint.opacity },
            data: {
              verb: "imports",
              sourcePath: b.source,
              targetPath: b.target,
              showLabel: paint.showLabel,
              bright: paint.bright,
              dimmed: paint.dimmed,
              direction: "neutral",
              curvatureIndex: (b.id.length % 5) - 2,
              parallelCount: 1,
              bundled: true,
              bundleCount: b.count,
              thin: false,
            },
          } satisfies Edge;
        })
      : [];

    const classEdges: Edge[] = classGraph.edges.map((e) => {
      const source = `class-${e.source}`;
      const target = `class-${e.target}`;
      const incident =
        selectedPath &&
        (source.startsWith("class-") || target.startsWith("class-"));
      const opacity = selectedPath ? (incident ? 0.9 : 0.2) : 0.35;
      return {
        id: `class-${e.id}`,
        source,
        target,
        type: "flow",
        data: {
          verb: "calls",
          sourcePath: source,
          targetPath: target,
          showLabel: Boolean(selectedPath),
        },
        style: { opacity },
      };
    });

    const bridgeEdges: Edge[] =
      selectedPath && classGraph.nodes.length && visibleIds.has(selectedPath)
        ? classGraph.nodes.map((c, i) => ({
            id: `bridge-${i}`,
            source: selectedPath,
            sourceHandle: "out-0",
            target: `class-${c.id}`,
            targetHandle: "in-0",
            type: "dashed",
            style: { opacity: 0.55 },
            data: { showLabel: false },
          }))
        : [];

    return [...fileEdges, ...bundleEdges, ...classEdges, ...bridgeEdges];
  }, [
    classGraph.edges,
    classGraph.nodes,
    focusLocked,
    hoverTick,
    layout,
    routedEdges,
    selectedPath,
    showAllEdges,
    visibleIds,
  ]);

  const focusNeighbors = useCallback(
    (path: string) => {
      const neighborIds = new Set<string>([path]);
      for (const e of routedEdges) {
        if (e.source === path) neighborIds.add(e.target);
        if (e.target === path) neighborIds.add(e.source);
      }
      void fitView({
        nodes: [...neighborIds].map((id) => ({ id })),
        padding: 0.22,
        duration: reducedMotion ? 0 : 380,
        minZoom: READABLE_MIN_ZOOM,
        maxZoom: 1.05,
      });
    },
    [fitView, reducedMotion, routedEdges],
  );

  useEffect(() => {
    if (selectedPath && focusLocked) {
      focusNeighbors(selectedPath);
    }
  }, [focusLocked, focusNeighbors, selectedPath]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFocusLocked(false);
        hoverRef.current = null;
        setHoverTick((t) => t + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onFocusNode = (e: Event) => {
      const path = (e as CustomEvent<{ path: string }>).detail?.path;
      if (!path) return;
      setFocusLocked(true);
      focusNeighbors(path);
    };
    window.addEventListener("repoviz-focus-node", onFocusNode);
    return () => window.removeEventListener("repoviz-focus-node", onFocusNode);
  }, [focusNeighbors]);

  const refit = useCallback(() => {
    if (focusLocked || !layout) return;
    const ids = layout.file.fitNodeIds ?? [];
    const positions = layout.file.positions;
    const t = setTimeout(() => {
      const el = flowRootRef.current;
      if (!el || ids.length === 0) return;

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const id of ids) {
        const position = positions.get(id);
        if (!position) continue;
        minX = Math.min(minX, position.x);
        minY = Math.min(minY, position.y);
        maxX = Math.max(maxX, position.x + FILE_NODE_WIDTH);
        maxY = Math.max(maxY, position.y + FILE_NODE_HEIGHT);
      }
      if (!Number.isFinite(minX)) return;

      void fitBounds(
        { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
        {
          padding: 0.14,
          duration: reducedMotion ? 0 : 280,
        },
      );
    }, 120);
    return () => clearTimeout(t);
  }, [fitBounds, focusLocked, layout, reducedMotion]);

  useEffect(() => {
    if (!layout || computing || focusLocked) return;
    return refit();
  }, [computing, focusLocked, layout, layoutKey, refit, showTooling, visibleNodes.length]);

  return (
    <div
      ref={flowRootRef}
      className="relative flex flex-1 flex-col min-h-0 max-h-full overflow-hidden repoviz-graph-surface"
    >
      <GraphEdgeMarkers />
      <div className="absolute left-3 top-11 z-[4] flex items-center gap-2 pointer-events-none flex-wrap max-w-[50%]">
        <p className="repoviz-section-label">import clusters</p>
        {focusLocked && (
          <span className="repoviz-mono-chip text-[9px] pointer-events-auto">selection zoom · esc</span>
        )}
      </div>
      <div className="absolute right-3 top-3 z-10 flex flex-wrap items-center justify-end gap-2 max-w-[min(100%,36rem)]">
        <EdgeLegend />
        {coverage && coverage.mapped > 0 && (
          <p className="pointer-events-none shrink-0">
            <CoverageLine coverage={coverage} />
          </p>
        )}
        {computing && (
          <span className="repoviz-frosted h-7 rounded-full border border-[var(--border-panel)] px-2.5 text-[10px] text-[var(--text-muted)] flex items-center">
            laying out…
          </span>
        )}
        {toolingCount > 0 && (
          <button
            type="button"
            onClick={() => setShowTooling((v) => !v)}
            aria-pressed={showTooling}
            className={[
              "repoviz-mono-chip h-7 text-[10px]",
              showTooling ? "text-[var(--accent)] border-[rgba(192,240,70,0.25)]" : "",
            ].join(" ")}
          >
            {showTooling ? "tooling: shown" : `tooling: hidden (${toolingCount})`}
          </button>
        )}
        <button
          type="button"
          onClick={() => onShowAllEdgesChange(!showAllEdges)}
          aria-pressed={showAllEdges}
          className={[
            "repoviz-frosted h-7 rounded-full border border-[var(--border-panel)] px-2.5 text-[10px] lowercase",
            showAllEdges
              ? "text-[var(--accent)] border-[rgba(192,240,70,0.25)]"
              : "text-[var(--text-muted)] hover:border-[rgba(255,255,255,0.12)]",
          ].join(" ")}
        >
          {showAllEdges ? "edges: all" : "edges: clusters"}
        </button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView={false}
        onNodeMouseEnter={(_, node) => {
          if (node.type === "file") bumpHover(node.id);
        }}
        onNodeMouseLeave={() => bumpHover(null)}
        onNodeClick={(_, node) => {
          if (node.type === "file" && typeof node.data?.path === "string") {
            onSelectStable(node.data.path);
          }
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        onlyRenderVisibleElements
        minZoom={READABLE_MIN_ZOOM}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
        className="repoviz-flow flex-1 min-h-0 bg-transparent"
        defaultEdgeOptions={{ type: "flow" }}
      >
      </ReactFlow>
      {computing && !layout && (
        <div className="absolute inset-0 flex items-center justify-center text-[13px] text-[var(--text-muted)] pointer-events-none">
          Computing graph layout…
        </div>
      )}
    </div>
  );
}

export function DualGraphLayer(props: DualGraphLayerProps) {
  return (
    <ReactFlowProvider>
      <DualGraphInner {...props} />
    </ReactFlowProvider>
  );
}