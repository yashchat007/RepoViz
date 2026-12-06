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
import { useCallback, useEffect, useMemo } from "react";

import type { FileGraph } from "@shared/types";

import { usePageVisible, usePrefersReducedMotion } from "@/hooks/use-page-visible";
import { layoutStreamingGrid } from "@/lib/graph-layout/streaming-grid-layout";

import { VerbEdge } from "./edges/verb-edge";
import { FileNode } from "./nodes/file-node";

const nodeTypes = { file: FileNode };
const edgeTypes = { verb: VerbEdge };

const FLOW_MARKER = {
  type: MarkerType.ArrowClosed,
  width: 14,
  height: 14,
  color: "rgba(192,240,70,0.65)",
} as const;

interface StreamingGraphLayerProps {
  fileGraph: FileGraph;
  readyPaths: ReadonlySet<string>;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  paused?: boolean;
}

function StreamingGraphInner({
  fileGraph,
  readyPaths,
  selectedPath,
  onSelectFile,
  paused,
}: StreamingGraphLayerProps) {
  const { fitView } = useReactFlow();
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = usePageVisible();
  const animationsOn = !paused && pageVisible && !reducedMotion;

  const positions = useMemo(() => layoutStreamingGrid(fileGraph), [fileGraph]);

  const nodes: Node[] = useMemo(
    () =>
      fileGraph.nodes.map((n) => {
        const pos = positions.get(n.id) ?? { x: 0, y: 0 };
        const ready = readyPaths.has(n.path);
        return {
          id: n.id,
          type: "file",
          position: pos,
          data: {
            path: n.path,
            category: n.category,
            metrics: n.metrics,
            selected: selectedPath === n.path,
            ghost: !ready,
            ready: ready || false,
            animateReducedMotion: reducedMotion,
            onSelect: onSelectFile,
          },
          draggable: false,
        };
      }),
    [fileGraph.nodes, onSelectFile, positions, readyPaths, reducedMotion, selectedPath],
  );

  const edges: Edge[] = useMemo(
    () =>
      fileGraph.edges.map((e) => {
        const lit = readyPaths.has(e.source) && readyPaths.has(e.target);
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: "verb",
          markerEnd: FLOW_MARKER,
          data: {
            reveal: true,
            animate: animationsOn,
            bright: lit && selectedPath === e.source,
            showLabel: false,
          },
        };
      }),
    [animationsOn, fileGraph.edges, readyPaths, selectedPath],
  );

  const onFit = useCallback(() => {
    void fitView({ padding: 0.2, maxZoom: 0.92, duration: reducedMotion ? 0 : 320 });
  }, [fitView, reducedMotion]);

  useEffect(() => {
    if (fileGraph.nodes.length > 0) {
      const t = window.setTimeout(onFit, 60);
      return () => clearTimeout(t);
    }
  }, [fileGraph.nodes.length, onFit]);

  return (
    <ReactFlow
      className="repoviz-flow repoviz-streaming-flow"
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      panOnScroll
      zoomOnScroll
      minZoom={0.12}
      maxZoom={1.4}
      proOptions={{ hideAttribution: true }}
    />
  );
}

export function StreamingGraphLayer(props: StreamingGraphLayerProps) {
  return (
    <ReactFlowProvider>
      <StreamingGraphInner {...props} />
    </ReactFlowProvider>
  );
}