import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  guessImportConnections,
  listExternalModuleImports,
  resolveModuleSpecifier,
} from "./import-heuristics";

const REPO_PATHS = [
  "shared/sync-merge.ts",
  "shared/sync-types.ts",
  "shared/today-note.ts",
  "src/hooks/useSyncEngine.ts",
];

describe("resolveModuleSpecifier", () => {
  it("maps TS ESM .js specifiers to .ts files", () => {
    const set = new Set(REPO_PATHS);
    assert.equal(
      resolveModuleSpecifier("shared/sync-merge.ts", "./sync-types.js", set),
      "shared/sync-types.ts",
    );
    assert.equal(
      resolveModuleSpecifier("shared/sync-merge.ts", "./today-note.js", set),
      "shared/today-note.ts",
    );
  });

  it("does not treat unresolved relatives as external packages", () => {
    const imports = listExternalModuleImports(
      "shared/sync-merge.ts",
      [
        `import type { SyncDocument } from './sync-types.js';`,
        `import { readToday } from './today-note.js';`,
        `import React from 'react';`,
      ].join("\n"),
      REPO_PATHS,
    );
  const specs = imports.map((i) => i.specifier);
    assert.deepEqual(specs, ["react"]);
  });

  it("dedupes graph import edges from content", () => {
    const edges = guessImportConnections(
      "shared/sync-merge.ts",
      [
        `import type { X } from './sync-types.js';`,
        `import { X } from './sync-types.js';`,
        `export { y } from './today-note.js';`,
      ].join("\n"),
      REPO_PATHS,
    );
    const targets = edges.map((e) => e.targetPath).sort();
    assert.deepEqual(targets, ["shared/sync-types.ts", "shared/today-note.ts"]);
  });
});