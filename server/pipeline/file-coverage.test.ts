import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { RepoFileBlob } from "@server/github/ingest";

import {
  alignBatchResultsToFiles,
  fillMissingIndexedFiles,
  missingIndexedPaths,
} from "./file-coverage";

describe("alignBatchResultsToFiles", () => {
  it("adds empty rows for batch files missing from provider results", () => {
    const batch = [
      { path: "src/lib/motion.ts", contentSha: "a" },
      { path: "src/lib/types.ts", contentSha: "b" },
    ];
    const aligned = alignBatchResultsToFiles(batch, []);
    assert.equal(aligned.length, 2);
    assert.equal(aligned[0]!.path, "src/lib/motion.ts");
    assert.equal(aligned[1]!.analysis, undefined);
  });
});

describe("fillMissingIndexedFiles", () => {
  it("ensures every indexed path has an analysis entry", () => {
    const files: RepoFileBlob[] = [
      {
        path: "src/lib/auth-hash-route.ts",
        sha: "x",
        content: "export {}",
        lineCount: 1,
      },
    ];
    const analyses = new Map();
    fillMissingIndexedFiles(files, analyses, ["src/lib/auth-hash-route.ts"], "summarizer_error");
    assert.equal(missingIndexedPaths(files, analyses).length, 0);
    const row = analyses.get("src/lib/auth-hash-route.ts");
    assert.equal(row?.summary, "");
    assert.ok(Array.isArray(row?.connections));
  });
});