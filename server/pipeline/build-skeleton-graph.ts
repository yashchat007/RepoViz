import type { FileGraph, FileGraphEdge } from "@shared/types";
import type { RepoFileBlob } from "@server/github/ingest";

import { guessImportConnections } from "./import-heuristics";

/** Provisional nodes + import edges before AI summaries complete. */
export function buildSkeletonFileGraph(files: RepoFileBlob[]): FileGraph {
  const paths = files.map((f) => f.path);
  const pathSet = new Set(paths);
  const edges: FileGraphEdge[] = [];
  const edgeKeys = new Set<string>();

  for (const file of files) {
    for (const conn of guessImportConnections(file.path, file.content, paths)) {
      if (!pathSet.has(conn.targetPath) || file.path === conn.targetPath) continue;
      const key = `${file.path}->${conn.targetPath}:${conn.verb}`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      edges.push({
        id: key,
        source: file.path,
        target: conn.targetPath,
        verb: conn.verb,
      });
    }
  }

  return {
    nodes: files.map((f) => ({
      id: f.path,
      path: f.path,
      summary: "",
      metrics: `${f.lineCount} lines`,
      summarized: false,
    })),
    edges,
  };
}