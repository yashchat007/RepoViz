import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  blendContextWithImportWeights,
  contextAffinityWeight,
  metaMapFromNodes,
  nameContextStems,
} from "./cluster-context-signals";
import { detectImportCommunities } from "./import-graph-communities";

describe("cluster-context-signals", () => {
  it("detects shared feature stems in filenames", () => {
    const a = nameContextStems("src/hooks/useStopwatchTick.ts");
    const b = nameContextStems("src/hooks/useFocusStopwatchClock.ts");
    assert.ok(a.some((s) => s.includes("stopwatch")));
    assert.ok(b.some((s) => s.includes("stopwatch")));
  });

  it("clusters same-folder sync files with weak imports via context blend", () => {
    const nodes = [
      { id: "shared/sync/a.ts", path: "shared/sync/a.ts", summary: "Sync queue handler" },
      { id: "shared/sync/b.ts", path: "shared/sync/b.ts", summary: "Sync merge logic" },
      { id: "shared/sync/c.ts", path: "shared/sync/c.ts", summary: "Sync transport" },
    ];
    const meta = metaMapFromNodes(nodes);
    const blended = blendContextWithImportWeights([], nodes.map((n) => n.id), meta);
    assert.ok(blended.length >= 2);
    const groups = detectImportCommunities(
      nodes.map((n) => n.id),
      blended,
    );
    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.length, 3);
  });

  it("adds weight for matching summary feature and folder", () => {
    const w = contextAffinityWeight(
      { path: "src/foo/sync-in.ts", summary: "Handles realtime sync" },
      { path: "src/foo/sync-out.ts", summary: "Applies sync patches" },
    );
    assert.ok(w >= 1.5);
  });
});