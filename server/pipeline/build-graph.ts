import type { ClassGraph, FileGraph, FileGraphEdge, FileGraphNode } from "@shared/types";
import type { FileInspectorData } from "@shared/pipeline";
import { normalizeFileAnalysis, type GeminiFileAnalysis } from "@server/summarizer/schemas";
import type { RepoFileBlob } from "@server/github/ingest";

import { guessImportConnections } from "./import-heuristics";

export function buildGraphFromAnalyses(
  files: RepoFileBlob[],
  analyses: Map<string, GeminiFileAnalysis>,
  options: { isMock: boolean },
): {
  fileGraph: FileGraph;
  classGraphs: Record<string, ClassGraph>;
  inspectors: Record<string, FileInspectorData>;
} {
  const pathSet = new Set(files.map((f) => f.path));
  const nodes: FileGraphNode[] = [];
  const edges: FileGraphEdge[] = [];
  const inspectors: Record<string, FileInspectorData> = {};
  const classGraphs: Record<string, ClassGraph> = {};

  for (const file of files) {
    const raw = analyses.get(file.path);
    if (!raw) continue;
    const analysis = normalizeFileAnalysis(raw, file.path);

    const importCount = analysis.connections.filter((c) => c.verb === "imports").length;

    nodes.push({
      id: file.path,
      path: file.path,
      summary: analysis.summary,
      category: analysis.category,
      metrics: `${importCount} imports · ${file.lineCount} lines`,
    });

    inspectors[file.path] = {
      path: file.path,
      summary: analysis.summary,
      bullets: analysis.bullets,
      connects: analysis.connections.map((c) => ({
        label: c.targetPath,
        detail: c.verb,
      })),
      codePreview: file.content.split("\n").slice(0, 24).join("\n"),
      category: analysis.category,
      metrics: `${importCount} imports · ${file.lineCount} lines`,
      isMock: options.isMock,
      contentSha: file.sha,
    };

    const edgeKeys = new Set<string>();
    const addEdge = (source: string, target: string, verb: string) => {
      if (!pathSet.has(target) || source === target) return;
      const key = `${source}->${target}:${verb}`;
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      edges.push({
        id: key,
        source,
        target,
        verb,
      });
    };

    for (const conn of analysis.connections) {
      addEdge(file.path, conn.targetPath, conn.verb);
    }

    for (const conn of guessImportConnections(file.path, file.content, files.map((f) => f.path))) {
      addEdge(file.path, conn.targetPath, conn.verb);
    }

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
  options: { isMock: boolean },
): {
  node: FileGraphNode;
  inspector: FileInspectorData;
  edges: FileGraphEdge[];
} {
  const normalized = normalizeFileAnalysis(analysis, file.path);
  const importCount = normalized.connections.filter((c) => c.verb === "imports").length;

  const node: FileGraphNode = {
    id: file.path,
    path: file.path,
    summary: normalized.summary,
    category: normalized.category,
    metrics: `${importCount} imports · ${file.lineCount} lines`,
  };

  const inspector: FileInspectorData = {
    path: file.path,
    summary: normalized.summary,
    bullets: normalized.bullets,
    connects: normalized.connections.map((c) => ({
      label: c.targetPath,
      detail: c.verb,
    })),
    codePreview: file.content.split("\n").slice(0, 24).join("\n"),
    category: normalized.category,
    metrics: `${importCount} imports · ${file.lineCount} lines`,
    isMock: options.isMock,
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

  for (const conn of normalized.connections) {
    addEdge(file.path, conn.targetPath, conn.verb);
  }

  return { node, inspector, edges };
}