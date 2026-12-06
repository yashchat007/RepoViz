import type { GraphEdgeVerb } from "@shared/types";

export type EdgeKind = "import" | "call" | "fetch" | "render" | "auth" | "other";

export interface EdgeVisualStyle {
  kind: EdgeKind;
  stroke: string;
  glow: string;
  marker: string;
  dashed: boolean;
  pulse: boolean;
  legendLabel: string;
}

export function edgeKindFromVerb(verb: GraphEdgeVerb): EdgeKind {
  const v = String(verb).toLowerCase();
  if (v === "imports" || v === "exports") return "import";
  if (v === "calls") return "call";
  if (v === "fetches") return "fetch";
  if (v === "renders") return "render";
  if (v === "authorizes") return "auth";
  return "other";
}

export function styleForEdgeVerb(verb: GraphEdgeVerb): EdgeVisualStyle {
  const kind = edgeKindFromVerb(verb);
  switch (kind) {
    case "import":
      return {
        kind,
        stroke: "rgba(192, 240, 70, 0.88)",
        glow: "rgba(192, 240, 70, 0.55)",
        marker: "#c0f046",
        dashed: false,
        pulse: false,
        legendLabel: "imports · solid lime",
      };
    case "call":
      return {
        kind,
        stroke: "rgba(255, 193, 77, 0.92)",
        glow: "rgba(255, 193, 77, 0.45)",
        marker: "#ffc14d",
        dashed: true,
        pulse: false,
        legendLabel: "calls · amber dashed",
      };
    case "fetch":
      return {
        kind,
        stroke: "rgba(90, 220, 255, 0.9)",
        glow: "rgba(90, 220, 255, 0.4)",
        marker: "#5adcff",
        dashed: true,
        pulse: false,
        legendLabel: "fetches · cyan dashed",
      };
    case "render":
      return {
        kind,
        stroke: "rgba(180, 255, 140, 0.75)",
        glow: "rgba(180, 255, 140, 0.35)",
        marker: "#b4ff8c",
        dashed: false,
        pulse: false,
        legendLabel: "renders",
      };
    case "auth":
      return {
        kind,
        stroke: "rgba(255, 140, 200, 0.85)",
        glow: "rgba(255, 140, 200, 0.35)",
        marker: "#ff8cc8",
        dashed: true,
        pulse: false,
        legendLabel: "authorizes",
      };
    default:
      return {
        kind: "other",
        stroke: "rgba(160, 170, 150, 0.7)",
        glow: "rgba(160, 170, 150, 0.25)",
        marker: "#a0aa96",
        dashed: true,
        pulse: false,
        legendLabel: "other",
      };
  }
}

export function basename(path: string): string {
  return path.split("/").pop() ?? path;
}

export function edgeSentence(sourcePath: string, targetPath: string, verb: GraphEdgeVerb): string {
  const v = String(verb).toLowerCase();
  return `${basename(sourcePath)} ${v} ${basename(targetPath)}`;
}

/** Spread parallel edges with distinct curvature. */
export function curvatureForEdge(index: number, total: number): number {
  if (total <= 1) return 0.28;
  const spread = 0.12;
  const mid = (total - 1) / 2;
  return 0.22 + (index - mid) * spread;
}