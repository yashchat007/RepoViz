"use client";

import {
  type Edge,
  type Node,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useEffect, useMemo } from "react";

import type { ClassGraph, FileGraph } from "@shared/types";

import { DashedEdge } from "./edges/dashed-edge";
import { VerbEdge } from "./edges/verb-edge";
import { ClassNode } from "./nodes/class-node";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode, class: ClassNode };
const edgeTypes = { verb: VerbEdge, dashed: DashedEdge };

interface DualGraphLayerProps {
  fileGraph: FileGraph;
  classGraph: ClassGraph;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
}

function DualGraphInner({
  fileGraph,
  classGraph,
  selectedPath,
  onSelectFile,
}: DualGraphLayerProps) {
  const { fitView } = useReactFlow();
  const hasSelection = Boolean(selectedPath);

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
    const fileEdges: Edge[] = fileGraph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: "verb",
      label: e.verb,
    }));

    const classEdges: Edge[] = classGraph.edges.map((e) => ({
      id: `class-${e.id}`,
      source: `class-${e.source}`,
      target: `class-${e.target}`,
      type: "verb",
      label: e.label,
    }));

    const bridgeEdges: Edge[] =
      selectedPath && classGraph.nodes.length
        ? classGraph.nodes.map((c, i) => ({
            id: `bridge-${i}`,
            source: selectedPath,
            sourceHandle: "bottom",
            target: `class-${c.id}`,
            targetHandle: "top",
            type: "dashed",
          }))
        : [];

    return [...fileEdges, ...classEdges, ...bridgeEdges];
  }, [classGraph.edges, classGraph.nodes, fileGraph.edges, selectedPath]);

  useEffect(() => {
    const t = setTimeout(() => fitView({ padding: 0.15 }), 60);
    return () => clearTimeout(t);
  }, [fitView, nodes.length, selectedPath]);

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
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        minZoom={0.5}
        maxZoom={1.4}
        proOptions={{ hideAttribution: true }}
        className="repoviz-flow bg-transparent"
      />
      {hasSelection && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 repoviz-frosted rounded-full px-4 py-1.5 text-[11px] text-[var(--text-secondary)] shadow-sm">
          Zoom in for file details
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