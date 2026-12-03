"use client";

import {
  Background,
  Controls,
  type Edge,
  type Node,
  ReactFlow,
  MiniMap,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo } from "react";

import type { FileGraph } from "@shared/types";

interface FilesGraphLayerProps {
  graph: FileGraph;
  onSelectFile: (path: string) => void;
}

export function FilesGraphLayer({ graph, onSelectFile }: FilesGraphLayerProps) {
  const nodes: Node[] = useMemo(
    () =>
      graph.nodes.map((n, index) => ({
        id: n.id,
        position: { x: (index % 3) * 220, y: Math.floor(index / 3) * 120 },
        data: {
          label: (
            <button
              type="button"
              className="text-left text-xs max-w-[180px]"
              onClick={() => onSelectFile(n.path)}
            >
              <span className="font-mono text-emerald-400 block truncate">
                {n.path}
              </span>
              <span className="text-zinc-400 line-clamp-2">{n.summary}</span>
            </button>
          ),
        },
        style: {
          background: "#18181b",
          border: "1px solid #3f3f46",
          borderRadius: 8,
          padding: 8,
          width: 200,
        },
      })),
    [graph.nodes, onSelectFile],
  );

  const edges: Edge[] = useMemo(
    () =>
      graph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.verb,
        animated: true,
        style: { stroke: "#71717a" },
        labelStyle: { fill: "#a1a1aa", fontSize: 10 },
      })),
    [graph.edges],
  );

  return (
    <ReactFlow nodes={nodes} edges={edges} fitView>
      <Background color="#27272a" gap={16} />
      <MiniMap
        nodeColor="#3f3f46"
        maskColor="rgba(0,0,0,0.6)"
        className="!bg-zinc-900"
      />
      <Controls />
    </ReactFlow>
  );
}