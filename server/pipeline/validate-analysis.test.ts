import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateAndRepairAnalysis } from "./validate-analysis";
import { buildUnsummarizedFileAnalysis } from "./unsummarized-analysis";

describe("validateAndRepairAnalysis", () => {
  it("strips edges with missing endpoints and counts summarized files", () => {
    const files = [
      { path: "src/a.ts", sha: "1", content: "import b from './b'", lineCount: 1 },
      { path: "src/b.ts", sha: "2", content: "", lineCount: 1 },
    ];
    const analyses = new Map([
      ["src/a.ts", buildUnsummarizedFileAnalysis("src/a.ts", files[0]!.content, ["src/a.ts", "src/b.ts"], "no_api_key")],
      ["src/b.ts", { path: "src/b.ts", summary: "ok", bullets: [], category: "CODE", connections: [], classes: [] }],
    ]);
    const fileGraph = {
      nodes: files.map((f) => ({ id: f.path, path: f.path, summary: "", summarized: f.path === "src/b.ts" })),
      edges: [
        { id: "e1", source: "src/a.ts", target: "src/b.ts", verb: "imports" },
        { id: "bad", source: "src/a.ts", target: "missing.ts", verb: "imports" },
      ],
    };
    const inspectors = {
      "src/a.ts": {
        path: "src/a.ts",
        summary: "",
        bullets: [],
        connects: [],
        codePreview: "",
        summarized: false,
        contentSha: "1",
      },
      "src/b.ts": {
        path: "src/b.ts",
        summary: "ok",
        bullets: [],
        connects: [],
        codePreview: "",
        summarized: true,
        contentSha: "2",
      },
    };
    const result = validateAndRepairAnalysis({
      files,
      treePaths: files.map((f) => f.path),
      fileGraph,
      inspectors,
      analyses,
    });
    assert.equal(result.mapped, 2);
    assert.equal(result.summarized, 1);
    assert.equal(result.fileGraph.edges.length, 1);
    assert.ok(result.warnings.some((w) => w.includes("invalid endpoints")));
  });
});