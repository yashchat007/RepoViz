"use client";

import {
  Background,
  Controls,
  type Edge,
  type Node,
  ReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo } from "react";

import type { ClassGraph } from "@shared/types";

interface ClassesGraphLayerProps {
  graph: ClassGraph;
}

export function ClassesGraphLayer({ graph }: ClassesGraphLayerProps) {
  const nodes: Node[] = useMemo(
    () =>
      graph.nodes.map((n, index) => ({
        id: n.id,
        position: { x: index * 240, y: 40 },
        data: {
          label: (
            <div className="text-xs max-w-[200px]">
              <span className="font-semibold text-sky-400 block">{n.name}</span>
              <span className="text-zinc-400">{n.description}</span>
            </div>
          ),
        },
        style: {
          background: "#18181b",
          border: "1px solid #3f3f46",
          borderRadius: 8,
          padding: 10,
          width: 220,
        },
      })),
    [graph.nodes],
  );

  const edges: Edge[] = useMemo(
    () =>
      graph.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label ?? "calls",
        style: { stroke: "#52525b" },
        labelStyle: { fill: "#a1a1aa", fontSize: 10 },
      })),
    [graph.edges],
  );

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <p className="px-4 py-2 text-xs text-zinc-500 border-b border-zinc-800 font-mono">
        {graph.filePath}
      </p>
      <div className="flex-1">
        <ReactFlow nodes={nodes} edges={edges} fitView>
          <Background color="#27272a" gap={16} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}