import type { FileGraph, FileGraphEdge } from "@shared/types";
import type { FileInspectorData } from "@shared/pipeline";
import type { RepoFileBlob } from "@server/github/ingest";
import type { GeminiFileAnalysis } from "@server/summarizer/schemas";

import { listExternalModuleImports } from "./import-heuristics";
import { analysisIsSummarized } from "./unsummarized-analysis";

export interface AnalysisValidationInput {
  files: RepoFileBlob[];
  treePaths: string[];
  fileGraph: FileGraph;
  inspectors: Record<string, FileInspectorData>;
  analyses: Map<string, GeminiFileAnalysis>;
}

export interface AnalysisValidationResult {
  fileGraph: FileGraph;
  warnings: string[];
  mapped: number;
  summarized: number;
  externalImportCount: number;
}

export function validateAndRepairAnalysis(input: AnalysisValidationInput): AnalysisValidationResult {
  const warnings: string[] = [];
  const pathSet = new Set(input.files.map((f) => f.path));
  const treeSet = new Set(input.treePaths);

  if (treeSet.size !== pathSet.size) {
    warnings.push(
      `Tree path count (${treeSet.size}) does not match loaded files (${pathSet.size}).`,
    );
  }
  for (const p of treeSet) {
    if (!pathSet.has(p)) {
      warnings.push(`Tree lists missing file blob: ${p}`);
    }
  }

  const nodeIds = new Set(input.fileGraph.nodes.map((n) => n.id));
  for (const p of pathSet) {
    if (!nodeIds.has(p)) {
      warnings.push(`Graph missing node for indexed file: ${p}`);
    }
  }
  for (const n of input.fileGraph.nodes) {
    if (!pathSet.has(n.id)) {
      warnings.push(`Graph node not in indexed files: ${n.id}`);
    }
    if (!input.inspectors[n.id]) {
      warnings.push(`Inspector missing for graph node: ${n.id}`);
    }
  }

  let summarized = 0;
  for (const file of input.files) {
    const analysis = input.analyses.get(file.path);
    const inspector = input.inspectors[file.path];
    if (analysis && analysisIsSummarized(analysis)) {
      summarized += 1;
    } else if (inspector?.summarized) {
      summarized += 1;
    }
  }

  const validEdges: FileGraphEdge[] = [];
  let strippedEdges = 0;
  for (const edge of input.fileGraph.edges) {
    if (!pathSet.has(edge.source) || !pathSet.has(edge.target)) {
      strippedEdges += 1;
      continue;
    }
    if (edge.source === edge.target) {
      strippedEdges += 1;
      continue;
    }
    validEdges.push(edge);
  }
  if (strippedEdges > 0) {
    warnings.push(`Removed ${strippedEdges} edge(s) with invalid endpoints.`);
  }

  let externalImportCount = 0;
  for (const file of input.files) {
    externalImportCount += listExternalModuleImports(file.path, file.content, [...pathSet]).length;
  }

  if (nodeIds.size !== pathSet.size) {
    warnings.push(
      `Mapped ${nodeIds.size} graph nodes for ${pathSet.size} indexed files (expected 1:1).`,
    );
  }

  return {
    fileGraph: { nodes: input.fileGraph.nodes, edges: validEdges },
    warnings,
    mapped: pathSet.size,
    summarized,
    externalImportCount,
  };
}