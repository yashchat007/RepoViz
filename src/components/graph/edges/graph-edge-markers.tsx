"use client";

/** SVG defs for per-kind arrowheads (referenced by FlowEdge). */
export function GraphEdgeMarkers() {
  return (
    <svg className="absolute w-0 h-0" aria-hidden>
      <defs>
        <marker
          id="repoviz-arrow-import"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#c0f046" />
        </marker>
        <marker
          id="repoviz-arrow-call"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#ffc14d" />
        </marker>
        <marker
          id="repoviz-arrow-fetch"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#5adcff" />
        </marker>
        <marker
          id="repoviz-arrow-render"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#b4ff8c" />
        </marker>
        <marker
          id="repoviz-arrow-auth"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#ff8cc8" />
        </marker>
        <marker
          id="repoviz-arrow-other"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#a0aa96" />
        </marker>
      </defs>
    </svg>
  );
}