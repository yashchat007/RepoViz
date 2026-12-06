import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  lookupParsedFileForRequest,
  mergeBatchAnalysesWithRequest,
  normalizeFileAnalysis,
  parseBatchResponseFromText,
  parseGeminiBatchResponse,
  salvageCompleteFileObjectsFromBatchJson,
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

describe("salvageCompleteFileObjectsFromBatchJson", () => {
  it("recovers closed file objects from truncated array", () => {
    const truncated = `{"files":[{"path":"a.ts","summary":"one","bullets":[],"category":"CODE","connections":[],"classes":[]},{"path":"b.ts","summary":"two","bullets":[],"category":"CODE","connections":[],"classes":[]},{"path":"c.ts","summary":"thi`;
    const salvaged = salvageCompleteFileObjectsFromBatchJson(truncated);
    assert.equal(salvaged.length, 2);
    assert.equal(salvaged[0]!.path, "a.ts");
    assert.equal(salvaged[1]!.path, "b.ts");
  });
});

describe("parseBatchResponseFromText", () => {
  it("uses salvage when JSON is truncated", () => {
    const text = `{"files":[{"path":"x.ts","summary":"ok","bullets":["a","b"],"category":"CODE","connections":[],"classes":[]},{"path":"y.ts","summary":"par`;
    const parsed = parseBatchResponseFromText(text);
    assert.equal(parsed.files.length, 1);
    assert.equal(parsed.files[0]!.path, "x.ts");
  });
});

describe("lookupParsedFileForRequest", () => {
  it("matches case-insensitive and suffix paths from model output", () => {
    const parsed = [
      normalizeFileAnalysis(
        {
          path: "components/ui/Button.tsx",
          summary: "Button component",
          bullets: ["a", "b"],
          category: "UI",
          connections: [],
          classes: [],
        },
        "components/ui/Button.tsx",
      ),
    ];
    const consumed = new Set<string>();
    const hit = lookupParsedFileForRequest(
      "src/components/ui/Button.tsx",
      parsed,
      consumed,
    );
    assert.equal(hit?.summary, "Button component");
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