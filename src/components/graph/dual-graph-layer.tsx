"use client";

import {
  type Edge,
  type Node,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { DashedEdge } from "./edges/dashed-edge";
import { VerbEdge } from "./edges/verb-edge";
import { ClassNode } from "./nodes/class-node";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode, class: ClassNode };
const edgeTypes = { verb: VerbEdge, dashed: DashedEdge };

const FADED_EDGE_OPACITY = 0.14;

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
): { opacity: number; showLabel: boolean } {
  if (showAllEdges) {
    return { opacity: 1, showLabel: true };
  }
  if (!focusNodeId) {
    return { opacity: 0, showLabel: false };
  }
  const incident = source === focusNodeId || target === focusNodeId;
  if (incident) {
    return { opacity: 1, showLabel: true };
  }
  return { opacity: FADED_EDGE_OPACITY, showLabel: false };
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

  const nodes: Node[] = useMemo(() => {
    const fileNodes: Node[] = fileGraph.nodes.map((n, index) => ({
      id: n.id,
      type: "file",
      position: { x: 40 + (index % 4) * 200, y: 48 + Math.floor(index / 4) * 110 },
      data: {
        path: n.path,
        category: n.category,
        metrics: n.metrics ?? n.summary.slice(0, 40),
        selected: selectedPath === n.path,
        dimmed: hasSelection && selectedPath !== n.path,
        onSelect: onSelectFile,
      },
    }));

    const classNodes: Node[] = classGraph.nodes.map((n, index) => ({
      id: `class-${n.id}`,
      type: "class",
      position: { x: 120 + index * 220, y: 320 },
      data: { name: n.name },
    }));

    return [...fileNodes, ...classNodes];
  }, [classGraph.nodes, fileGraph.nodes, hasSelection, onSelectFile, selectedPath]);

  const edges: Edge[] = useMemo(() => {
    const fileEdges: Edge[] = fileGraph.edges.map((e) => {
      const paint = edgePaint(e.source, e.target, focusNodeId, showAllEdges);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: "verb",
        label: e.verb,
        style: { opacity: paint.opacity },
        data: { showLabel: paint.showLabel },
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
        type: "verb",
        label: e.label,
        style: { opacity: paint.opacity },
        data: { showLabel: paint.showLabel },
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
              sourceHandle: "bottom",
              target,
              targetHandle: "top",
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
    const t = setTimeout(() => fitView({ padding: 0.15, duration: 220 }), 80);
    return () => clearTimeout(t);
  }, [fitView]);

  useEffect(() => {
    return refit();
  }, [refit, nodes.length, selectedPath, layoutKey]);

  return (
    <div className="relative flex-1 min-h-0">
      <p className="repoviz-section-label absolute left-4 top-3 z-10">Files</p>
      {hasSelection && (
        <p className="repoviz-section-label absolute left-4 top-[272px] z-10">
          Classes
        </p>
      )}
      {hasSelection && (
        <div
          className="absolute left-0 right-0 top-[255px] border-t border-dashed border-[var(--border-panel)] pointer-events-none"
          aria-hidden
        />
      )}
      <div className="absolute right-3 top-3 z-10">
        <button
          type="button"
          onClick={() => onShowAllEdgesChange(!showAllEdges)}
          aria-pressed={showAllEdges}
          className={[
            "repoviz-frosted h-7 rounded-full border border-[var(--border-panel)] px-2.5 text-[10px]",
            showAllEdges
              ? "bg-white/90 text-[var(--text-primary)]"
              : "text-[var(--text-muted)] hover:bg-white/60",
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
        onNodeMouseEnter={(_, node) => setHoveredNodeId(node.id)}
        onNodeMouseLeave={() => setHoveredNodeId(null)}
        fitView
        minZoom={0.5}
        maxZoom={1.4}
        proOptions={{ hideAttribution: true }}
        className="repoviz-flow bg-transparent"
      />
      {hasSelection && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 repoviz-frosted rounded-full px-4 py-1.5 text-[11px] text-[var(--text-secondary)] shadow-sm">
          Hover or select a node to reveal connections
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