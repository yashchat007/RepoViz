import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  detectImportCommunities,
  pairsToWeightedEdges,
  TARGET_CLUSTER_MAX,
} from "./import-graph-communities";

describe("import-graph-communities", () => {
  it("weights mutual imports higher", () => {
    const weighted = pairsToWeightedEdges([
      { source: "a", target: "b" },
      { source: "b", target: "a" },
    ]);
    assert.equal(weighted.length, 1);
    assert.ok(weighted[0]!.weight > 2);
  });

  it("splits two cliques with a bridge into separate islands", () => {
    const pairs = [
      { source: "a1", target: "a2" },
      { source: "a2", target: "a3" },
      { source: "a3", target: "a1" },
      { source: "b1", target: "b2" },
      { source: "b2", target: "b3" },
      { source: "b3", target: "b1" },
      { source: "a1", target: "b1" },
    ];
    const weighted = pairsToWeightedEdges(pairs);
    const members = ["a1", "a2", "a3", "b1", "b2", "b3"];
    const groups = detectImportCommunities(members, weighted);
    assert.ok(groups.length >= 2);
    for (const g of groups) {
      assert.ok(g.length <= TARGET_CLUSTER_MAX);
    }
  });
});