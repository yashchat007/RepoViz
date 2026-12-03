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

import type { FileGraph } from "@shared/types";

import { VerbEdge } from "./edges/verb-edge";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode };
const edgeTypes = { verb: VerbEdge };

interface FilesGraphLayerProps {
  graph: FileGraph;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
}

function FilesGraphInner({
  graph,
  selectedPath,
  onSelectFile,
}: FilesGraphLayerProps) {
  const { fitView } = useReactFlow();

  const nodes: Node[] = useMemo(
    () =>
      graph.nodes.map((n, index) => ({
        id: n.id,
        type: "file",
        position: { x: 80 + (index % 3) * 240, y: 40 + Math.floor(index / 3) * 130 },
        data: {
          path: n.path,
          summary: n.summary,
          selected: selectedPath === n.path,
          onSelect: onSelectFile,
        },
      })),
    [graph.nodes, onSelectFile, selectedPath],
  );

  const edges: Edge[] = useMemo(
    () =>
      graph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: "verb",
        label: e.verb,
      })),
    [graph.edges],
  );

  useEffect(() => {
    const t = setTimeout(() => fitView({ padding: 0.2 }), 50);
    return () => clearTimeout(t);
  }, [fitView, nodes.length, selectedPath]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
      proOptions={{ hideAttribution: true }}
      className="repoviz-flow bg-transparent"
    >
      <div className="absolute left-3 top-2 z-10 text-[11px] font-semibold uppercase tracking-wide text-text-muted pointer-events-none">
        Layer 1 · Files
      </div>
    </ReactFlow>
  );
}

export function FilesGraphLayer(props: FilesGraphLayerProps) {
  return (
    <div className="relative flex-[58] min-h-[220px] border-b border-[var(--panel-border)]">
      <ReactFlowProvider>
        <FilesGraphInner {...props} />
      </ReactFlowProvider>
    </div>
  );
}