import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  mergeBatchAnalysesWithRequest,
  normalizeFileAnalysis,
  parseGeminiBatchResponse,
} from "./schemas";

describe("normalizeFileAnalysis", () => {
  it("defaults missing connections and classes arrays", () => {
    const out = normalizeFileAnalysis(
      { path: "src/app/page.tsx", summary: "ok" },
      "fallback.ts",
    );
    assert.equal(out.path, "src/app/page.tsx");
    assert.deepEqual(out.connections, []);
    assert.deepEqual(out.classes, []);
    assert.deepEqual(out.bullets, []);
  });

  it("allows enrich-style access without undefined.length", () => {
    const partial = normalizeFileAnalysis(
      { summary: "x", connections: undefined, classes: undefined },
      "src/x.ts",
    );
    assert.equal(partial.classes.length, 0);
    assert.equal(partial.connections.length, 0);
  });
});

describe("parseGeminiBatchResponse", () => {
  it("handles missing files array", () => {
    const out = parseGeminiBatchResponse({});
    assert.deepEqual(out.files, []);
  });
});

describe("mergeBatchAnalysesWithRequest", () => {
  it("fills missing paths and keeps valid partial entries", () => {
    const merged = mergeBatchAnalysesWithRequest(
      ["a.ts", "b.ts", "c.ts"],
      [
        {
          path: "a.ts",
          summary: "A",
          bullets: [],
          category: "CODE",
          connections: [],
          classes: [],
        },
      ],
    );
    assert.equal(merged.length, 3);
    assert.equal(merged[0]!.summary, "A");
    assert.equal(merged[1]!.summary, "");
    assert.equal(merged[2]!.summary, "");
  });
});