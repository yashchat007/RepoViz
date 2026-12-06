"use client";

import {
  type Edge,
  type Node,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { useDualGraphLayout } from "@/hooks/use-dual-graph-layout";
import {
  filterFileGraphForView,
  isToolingPath,
} from "@/lib/graph-layout/file-visibility";

import { DashedEdge } from "./edges/dashed-edge";
import { VerbEdge } from "./edges/verb-edge";
import { ClassNode } from "./nodes/class-node";
import { ClusterNode } from "./nodes/cluster-node";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode, class: ClassNode, cluster: ClusterNode };
const edgeTypes = { verb: VerbEdge, dashed: DashedEdge };

const FLOW_EDGE_BASE_OPACITY = 0.38;
const FADED_EDGE_OPACITY = 0.12;

const FLOW_MARKER = {
  type: MarkerType.ArrowClosed,
  width: 16,
  height: 16,
  color: "var(--edge-stroke)",
} as const;

interface DualGraphLayerProps {
  fileGraph: FileGraph;
  classGraph: ClassGraph;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  layoutKey: string;
  showAllEdges: boolean;
  onShowAllEdgesChange: (value: boolean) => void;
}

function edgePaint(
  source: string,
  target: string,
  focusNodeId: string | null,
  showAllEdges: boolean,
  visibleIds: Set<string>,
): { opacity: number; showLabel: boolean; bright: boolean } {
  if (!visibleIds.has(source) || !visibleIds.has(target)) {
    return { opacity: 0, showLabel: false, bright: false };
  }

  const toolingEdge = isToolingPath(source) || isToolingPath(target);

  if (showAllEdges) {
    return { opacity: toolingEdge ? 0.35 : 0.55, showLabel: true, bright: false };
  }

  const incident = Boolean(focusNodeId) && (source === focusNodeId || target === focusNodeId);
  if (incident) {
    return { opacity: 1, showLabel: true, bright: true };
  }

  if (!toolingEdge) {
    if (focusNodeId) {
      return { opacity: FADED_EDGE_OPACITY, showLabel: false, bright: false };
    }
    return { opacity: FLOW_EDGE_BASE_OPACITY, showLabel: false, bright: false };
  }

  return { opacity: 0, showLabel: false, bright: false };
}

function DualGraphInner({
  fileGraph,
  classGraph,
  selectedPath,
  onSelectFile,
  layoutKey,
  showAllEdges,
  onShowAllEdgesChange,
}: DualGraphLayerProps) {
  const { fitView } = useReactFlow();
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [showTooling, setShowTooling] = useState(false);
  const hasSelection = Boolean(selectedPath);
  const focusNodeId = hoveredNodeId ?? selectedPath;

  const { nodes: visibleNodes, edges: visibleEdges, toolingCount, visibleIds } = useMemo(
    () => filterFileGraphForView(fileGraph, showTooling),
    [fileGraph, showTooling],
  );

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
      fileNodes.push({
        id: n.id,
        type: "file",
        position: pos,
        data: {
          path: n.path,
          category: n.category,
          metrics: n.metrics ?? n.summary.slice(0, 40),
          selected: selectedPath === n.path,
          dimmed: hasSelection && selectedPath !== n.path,
          focused: focusNodeId === n.id,
          onSelect: onSelectFile,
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
    focusNodeId,
    hasSelection,
    layout,
    onSelectFile,
    selectedPath,
    visibleNodes,
  ]);

  const edges: Edge[] = useMemo(() => {
    const paintFor = (source: string, target: string) =>
      edgePaint(source, target, focusNodeId, showAllEdges, visibleIds);

    const fileEdges: Edge[] = fileGraph.edges.map((e) => {
      const paint = paintFor(e.source, e.target);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: "right",
        targetHandle: "left",
        type: "verb",
        label: e.verb,
        markerEnd: FLOW_MARKER,
        style: { opacity: paint.opacity },
        data: { showLabel: paint.showLabel, bright: paint.bright },
      };
    });

    const classEdges: Edge[] = classGraph.edges.map((e) => {
      const source = `class-${e.source}`;
      const target = `class-${e.target}`;
      const paint = paintFor(source, target);
      return {
        id: `class-${e.id}`,
        source,
        target,
        sourceHandle: "right",
        targetHandle: "left",
        type: "verb",
        label: e.label,
        markerEnd: FLOW_MARKER,
        style: { opacity: paint.opacity },
        data: { showLabel: paint.showLabel, bright: paint.bright },
      };
    });

    const bridgeEdges: Edge[] =
      selectedPath && classGraph.nodes.length && visibleIds.has(selectedPath)
        ? classGraph.nodes.map((c, i) => {
            const source = selectedPath;
            const target = `class-${c.id}`;
            const paint = paintFor(source, target);
            return {
              id: `bridge-${i}`,
              source,
              sourceHandle: "right",
              target,
              targetHandle: "left",
              type: "dashed",
              style: { opacity: paint.opacity },
              data: { showLabel: false },
            };
          })
        : [];

    return [...fileEdges, ...classEdges, ...bridgeEdges];
  }, [
    classGraph.edges,
    classGraph.nodes,
    fileGraph.edges,
    focusNodeId,
    selectedPath,
    showAllEdges,
    visibleIds,
  ]);

  const refit = useCallback(() => {
    const ids = layout?.file.fitNodeIds ?? [];
    const t = setTimeout(() => {
      if (ids.length > 0) {
        fitView({
          nodes: ids.map((id) => ({ id })),
          padding: 0.22,
          duration: 320,
          minZoom: 0.28,
          maxZoom: 0.88,
        });
      } else {
        fitView({ padding: 0.14, duration: 320 });
      }
    }, 140);
    return () => clearTimeout(t);
  }, [fitView, layout?.file.fitNodeIds]);

  useEffect(() => {
    if (!layout || computing) return;
    return refit();
  }, [computing, layout, layoutKey, refit, showTooling, visibleNodes.length, selectedPath]);

  return (
    <div className="relative flex-1 min-h-0 repoviz-graph-surface">
      <div className="absolute left-4 top-3 z-10 flex items-center gap-2">
        <p className="repoviz-section-label">file flow</p>
        <span className="font-mono text-[10px] lowercase text-[var(--text-muted)]">
          entry → ui → hooks → client → api → data
        </span>
      </div>
      {hasSelection && classGraph.nodes.length > 0 && (
        <p className="repoviz-section-label absolute left-4 bottom-[22%] z-10 pointer-events-none">
          classes · {selectedPath?.split("/").pop()}
        </p>
      )}
      <div className="absolute right-3 top-3 z-10 flex flex-wrap items-center justify-end gap-2 max-w-[50%]">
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
            title={`${toolingCount} config, script, and test files`}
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
          {showAllEdges ? "edges: all" : "edges: focus"}
        </button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeMouseEnter={(_, node) => {
          if (node.type !== "cluster") setHoveredNodeId(node.id);
        }}
        onNodeMouseLeave={() => setHoveredNodeId(null)}
        nodesDraggable={false}
        nodesConnectable={false}
        minZoom={0.15}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
        className="repoviz-flow bg-transparent"
        defaultEdgeOptions={{ type: "verb" }}
      />
      {computing && !layout && (
        <div className="absolute inset-0 flex items-center justify-center text-[13px] text-[var(--text-muted)]">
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