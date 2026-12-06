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

import { DashedEdge } from "./edges/dashed-edge";
import { VerbEdge } from "./edges/verb-edge";
import { ClassNode } from "./nodes/class-node";
import { ClusterNode } from "./nodes/cluster-node";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode, class: ClassNode, cluster: ClusterNode };
const edgeTypes = { verb: VerbEdge, dashed: DashedEdge };

const FADED_EDGE_OPACITY = 0.14;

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
): { opacity: number; showLabel: boolean; bright: boolean } {
  if (showAllEdges) {
    return { opacity: 0.55, showLabel: true, bright: false };
  }
  if (!focusNodeId) {
    return { opacity: 0, showLabel: false, bright: false };
  }
  const incident = source === focusNodeId || target === focusNodeId;
  if (incident) {
    return { opacity: 1, showLabel: true, bright: true };
  }
  return { opacity: FADED_EDGE_OPACITY, showLabel: false, bright: false };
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
  const hasSelection = Boolean(selectedPath);
  const focusNodeId = hoveredNodeId ?? selectedPath;

  const { layout, computing } = useDualGraphLayout(fileGraph, classGraph, selectedPath);

  const nodes: Node[] = useMemo(() => {
    if (!layout) return [];

    const clusterNodes: Node[] = [...layout.file.clusterBounds.entries()].map(
      ([id, bounds]) => ({
        id,
        type: "cluster",
        position: { x: bounds.x, y: bounds.y },
        data: { label: bounds.label },
        style: { width: bounds.width, height: bounds.height },
        selectable: false,
        draggable: false,
        zIndex: -1,
      }),
    );

    const fileNodes: Node[] = fileGraph.nodes.map((n) => {
      const pos = layout.file.positions.get(n.id) ?? { x: 0, y: 0 };
      return {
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
      };
    });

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
    fileGraph.nodes,
    hasSelection,
    layout,
    onSelectFile,
    selectedPath,
    focusNodeId,
  ]);

  const edges: Edge[] = useMemo(() => {
    const fileEdges: Edge[] = fileGraph.edges.map((e) => {
      const paint = edgePaint(e.source, e.target, focusNodeId, showAllEdges);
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
      const paint = edgePaint(source, target, focusNodeId, showAllEdges);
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
      selectedPath && classGraph.nodes.length
        ? classGraph.nodes.map((c, i) => {
            const source = selectedPath;
            const target = `class-${c.id}`;
            const paint = edgePaint(source, target, focusNodeId, showAllEdges);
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
  ]);

  const refit = useCallback(() => {
    const t = setTimeout(() => fitView({ padding: 0.12, duration: 280 }), 120);
    return () => clearTimeout(t);
  }, [fitView]);

  useEffect(() => {
    if (!layout || computing) return;
    return refit();
  }, [computing, layout, layoutKey, refit, nodes.length, selectedPath]);

  return (
    <div className="relative flex-1 min-h-0">
      <div className="absolute left-4 top-3 z-10 flex items-center gap-2">
        <p className="repoviz-section-label">file flow</p>
        <span className="font-mono text-[10px] lowercase text-[var(--text-muted)]">
          entry → ui → hooks → client → api → data
        </span>
      </div>
      {hasSelection && classGraph.nodes.length > 0 && (
        <p className="repoviz-section-label absolute left-4 bottom-[22%] z-10 pointer-events-none">
          Classes in {selectedPath?.split("/").pop()}
        </p>
      )}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        {computing && (
          <span className="repoviz-frosted h-7 rounded-full border border-[var(--border-panel)] px-2.5 text-[10px] text-[var(--text-muted)] flex items-center">
            Laying out…
          </span>
        )}
        <button
          type="button"
          onClick={() => onShowAllEdgesChange(!showAllEdges)}
          aria-pressed={showAllEdges}
          className={[
            "repoviz-frosted h-7 rounded-full border border-[var(--border-panel)] px-2.5 text-[10px]",
            showAllEdges
              ? "text-[var(--accent)] border-[rgba(192,240,70,0.25)]"
              : "text-[var(--text-muted)] hover:border-[rgba(255,255,255,0.12)]",
          ].join(" ")}
        >
          {showAllEdges ? "Edges: all" : "Edges: focus"}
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
        minZoom={0.2}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
        className="repoviz-flow bg-transparent"
        defaultEdgeOptions={{
          type: "verb",
        }}
      />
      {!showAllEdges && layout && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 repoviz-frosted rounded-full px-4 py-1.5 text-[11px] text-[var(--text-secondary)] shadow-sm">
          Hover or select a node to reveal flow arrows
        </div>
      )}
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