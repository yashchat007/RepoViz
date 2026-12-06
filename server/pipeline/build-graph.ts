import type { ClassGraph, FileGraph, FileGraphEdge, FileGraphNode } from "@shared/types";
import type { FileInspectorData } from "@shared/pipeline";
import type { NotSummarizedReason } from "@shared/coverage";
import { normalizeFileAnalysis, type GeminiFileAnalysis } from "@server/summarizer/schemas";
import type { RepoFileBlob } from "@server/github/ingest";

import { guessImportConnections, listExternalModuleImports } from "./import-heuristics";
import {
  analysisIsSummarized,
  buildUnsummarizedFileAnalysis,
  isPlaceholderSummaryText,
} from "./unsummarized-analysis";

function inspectorConnectsFromEdges(
  path: string,
  file: RepoFileBlob,
  fileEdges: FileGraphEdge[],
  allPaths: string[],
): FileInspectorData["connects"] {
  const outgoing = fileEdges
    .filter((e) => e.source === path)
    .sort((a, b) => a.target.localeCompare(b.target))
    .map((e) => ({
      label: e.target,
      detail: e.verb,
      external: false as const,
    }));

  const external = listExternalModuleImports(file.path, file.content, allPaths).map((ext) => ({
    label: ext.label,
    detail: "external package",
    external: true as const,
  }));

  return [...outgoing, ...external];
}

function summarizedFromAnalysis(
  analysis: GeminiFileAnalysis,
  toolingPath: boolean,
): { summarized: boolean; reason?: NotSummarizedReason } {
  const extra = analysis as GeminiFileAnalysis & { notSummarizedReason?: NotSummarizedReason };
  if (extra.notSummarizedReason) {
    return { summarized: false, reason: extra.notSummarizedReason };
  }
  if (toolingPath) return { summarized: true };
  if (isPlaceholderSummaryText(analysis.summary)) {
    return { summarized: false, reason: "summarizer_error" };
  }
  return { summarized: analysisIsSummarized(analysis, { toolingPath }) };
}

export function buildGraphFromAnalyses(
  files: RepoFileBlob[],
  analyses: Map<string, GeminiFileAnalysis>,
  options: { isToolingPath: (path: string) => boolean },
): {
  fileGraph: FileGraph;
  classGraphs: Record<string, ClassGraph>;
  inspectors: Record<string, FileInspectorData>;
} {
  const allPaths = files.map((f) => f.path);
  const pathSet = new Set(allPaths);
  const nodes: FileGraphNode[] = [];
  const edges: FileGraphEdge[] = [];
  const inspectors: Record<string, FileInspectorData> = {};
  const classGraphs: Record<string, ClassGraph> = {};
  const edgeKeys = new Set<string>();

  const addEdge = (source: string, target: string, verb: string) => {
    if (!pathSet.has(target) || !pathSet.has(source) || source === target) return;
    const key = `${source}->${target}:${verb}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ id: key, source, target, verb });
  };

  for (const file of files) {
    const tooling = options.isToolingPath(file.path);
    const raw =
      analyses.get(file.path) ??
      buildUnsummarizedFileAnalysis(file.path, file.content, allPaths, "summarizer_error");
    const analysis = normalizeFileAnalysis(raw, file.path);
    const { summarized, reason } = summarizedFromAnalysis(analysis, tooling);

    const resolvedImports = guessImportConnections(file.path, file.content, allPaths);
    const fileEdgeList: FileGraphEdge[] = [];
    const addLocalEdge = (source: string, target: string, verb: string) => {
      const before = edges.length;
      addEdge(source, target, verb);
      if (edges.length > before) fileEdgeList.push(edges[edges.length - 1]!);
    };
    for (const conn of resolvedImports) {
      addLocalEdge(file.path, conn.targetPath, conn.verb);
    }

    const importCount = fileEdgeList.filter((e) => e.verb === "imports").length;
    const metrics = `${importCount} imports · ${file.lineCount} lines`;

    nodes.push({
      id: file.path,
      path: file.path,
      summary: summarized ? analysis.summary : "",
      category: analysis.category,
      metrics,
      summarized,
    });

    inspectors[file.path] = {
      path: file.path,
      summary: summarized ? analysis.summary : "",
      bullets: summarized ? analysis.bullets : [],
      connects: inspectorConnectsFromEdges(file.path, file, fileEdgeList, allPaths),
      codePreview: file.content.split("\n").slice(0, 24).join("\n"),
      category: analysis.category,
      metrics,
      summarized,
      notSummarizedReason: summarized ? undefined : reason,
      contentSha: file.sha,
    };

    if (analysis.classes.length > 0) {
      classGraphs[file.path] = {
        filePath: file.path,
        nodes: analysis.classes.map((c) => ({
          id: c.name,
          name: c.name,
          description: c.description,
          filePath: file.path,
        })),
        edges: analysis.classes.flatMap((c, i) => {
          const names = new Set(analysis.classes.map((x) => x.name));
          return c.calls
            .filter((target) => names.has(target))
            .map((target, j) => ({
              id: `ce-${i}-${j}`,
              source: c.name,
              target,
              label: "calls",
            }));
        }),
      };
    }
  }

  return {
    fileGraph: { nodes, edges },
    classGraphs,
    inspectors,
  };
}

export function buildPartialFileFromAnalysis(
  file: RepoFileBlob,
  analysis: GeminiFileAnalysis,
  options: { isToolingPath: (path: string) => boolean; allPaths: string[] },
): {
  node: FileGraphNode;
  inspector: FileInspectorData;
  edges: FileGraphEdge[];
} {
  const allPaths = options.allPaths;
  const normalized = normalizeFileAnalysis(analysis, file.path);
  const tooling = options.isToolingPath(file.path);
  const { summarized, reason } = summarizedFromAnalysis(normalized, tooling);
  const resolvedImports = guessImportConnections(file.path, file.content, allPaths);
  const metrics = `${resolvedImports.filter((c) => c.verb === "imports").length} imports · ${file.lineCount} lines`;

  const node: FileGraphNode = {
    id: file.path,
    path: file.path,
    summary: summarized ? normalized.summary : "",
    category: normalized.category,
    metrics,
    summarized,
  };

  const inspector: FileInspectorData = {
    path: file.path,
    summary: summarized ? normalized.summary : "",
    bullets: summarized ? normalized.bullets : [],
    connects: [
      ...resolvedImports.map((c) => ({
        label: c.targetPath,
        detail: c.verb,
        external: false as const,
      })),
      ...listExternalModuleImports(file.path, file.content, allPaths).map((ext) => ({
        label: ext.label,
        detail: "external package",
        external: true as const,
      })),
    ],
    codePreview: file.content.split("\n").slice(0, 24).join("\n"),
    category: normalized.category,
    metrics,
    summarized,
    notSummarizedReason: summarized ? undefined : reason,
    contentSha: file.sha,
  };

  const edges: FileGraphEdge[] = [];
  const edgeKeys = new Set<string>();
  const addEdge = (source: string, target: string, verb: string) => {
    const key = `${source}->${target}:${verb}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ id: key, source, target, verb });
  };

  for (const conn of resolvedImports) {
    addEdge(file.path, conn.targetPath, conn.verb);
  }

  return { node, inspector, edges };
}