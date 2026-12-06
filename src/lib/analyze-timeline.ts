import type { AnalyzeProgressEvent, AnalyzeStage } from "@shared/pipeline";

export type TimelineStepId = "fetch" | "files" | "ai" | "graph" | "layout";

export interface TimelineStep {
  id: TimelineStepId;
  label: string;
}

export const ANALYZE_TIMELINE: TimelineStep[] = [
  { id: "fetch", label: "fetching tree" },
  { id: "files", label: "reading files" },
  { id: "ai", label: "AI summaries" },
  { id: "graph", label: "building graph" },
  { id: "layout", label: "layout" },
];

const STAGE_INDEX: Record<AnalyzeStage, number> = {
  config_check: 0,
  github_tree: 0,
  github_files: 1,
  cache_lookup: 1,
  summarize: 2,
  graph_build: 3,
  layout: 4,
  done: 4,
};

export function resolveTimelineState(
  progress: AnalyzeProgressEvent | null,
  options: { layoutActive: boolean },
): { currentIndex: number; completedThrough: number } {
  const stage = progress?.stage ?? "config_check";
  let currentIndex = STAGE_INDEX[stage] ?? 0;
  if (options.layoutActive) currentIndex = 4;
  const completedThrough = Math.max(0, currentIndex - 1);
  return { currentIndex, completedThrough };
}

export const GRAPH_READING_TIPS = [
  "Clusters group files by folder — follow left-to-right flow from entry to data.",
  "Lime edges show imports and calls; brighter wires mean the focused file.",
  "Ghost nodes appear first; they light up when AI summaries land.",
  "Use the file tree on the left to jump once nodes are ready.",
  "Toggle edges focus vs all to declutter dense repos.",
];