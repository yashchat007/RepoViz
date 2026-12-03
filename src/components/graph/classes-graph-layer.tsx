"use client";

import {
  type Edge,
  type Node,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import { useEffect, useMemo } from "react";

import type { ClassGraph } from "@shared/types";

import { VerbEdge } from "./edges/verb-edge";
import { ClassNode } from "./nodes/class-node";

const nodeTypes = { class: ClassNode };
const edgeTypes = { verb: VerbEdge };

interface ClassesGraphLayerProps {
  graph: ClassGraph;
  visible: boolean;
}

function ClassesGraphInner({ graph }: Pick<ClassesGraphLayerProps, "graph">) {
  const { fitView } = useReactFlow();

  const nodes: Node[] = useMemo(
    () =>
      graph.nodes.map((n, index) => ({
        id: n.id,
        type: "class",
        position: { x: 60 + index * 260, y: 24 },
        data: {
          name: n.name,
          description: n.description,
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
        type: "verb",
        label: e.label ?? "calls",
      })),
    [graph.edges],
  );

  useEffect(() => {
    const t = setTimeout(() => fitView({ padding: 0.25 }), 50);
    return () => clearTimeout(t);
  }, [fitView, nodes.length, graph.filePath]);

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
        Layer 2 · Classes —{" "}
        <span className="font-mono normal-case font-normal">{graph.filePath}</span>
      </div>
    </ReactFlow>
  );
}

export function ClassesGraphLayer({ graph, visible }: ClassesGraphLayerProps) {
  if (!visible) {
    return (
      <div className="flex-[42] min-h-[160px] flex items-center justify-center text-xs text-text-muted">
        Select a file to open its class diagram below.
      </div>
    );
  }

  return (
    <div className="relative flex-[42] min-h-[200px]">
      <ReactFlowProvider>
        <ClassesGraphInner graph={graph} />
      </ReactFlowProvider>
    </div>
  );
}