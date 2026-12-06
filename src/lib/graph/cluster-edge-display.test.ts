import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildCrossClusterBundles,
  clusterLabelForPaths,
  filterIntraClusterEdges,
} from "./cluster-edge-display";

describe("cluster-edge-display", () => {
  it("labels sync and hooks clusters from paths", () => {
    assert.equal(
      clusterLabelForPaths(["shared/sync/foo.ts", "shared/sync/bar.ts"]),
      "sync",
    );
    assert.equal(clusterLabelForPaths(["src/hooks/use-x.ts"]), "hooks");
  });

  it("bundles cross-cluster import counts between hubs", () => {
    const nodeClusterKey = new Map([
      ["a.ts", "c1"],
      ["b.ts", "c1"],
      ["c.ts", "c2"],
    ]);
    const hubByCluster = new Map([
      ["c1", "a.ts"],
      ["c2", "c.ts"],
    ]);
    const bundles = buildCrossClusterBundles(
      [
        { id: "e1", source: "a.ts", target: "c.ts", verb: "imports" },
        { id: "e2", source: "b.ts", target: "c.ts", verb: "imports" },
      ],
      nodeClusterKey,
      hubByCluster,
    );
    assert.equal(bundles.length, 1);
    assert.equal(bundles[0]!.count, 2);
    assert.equal(bundles[0]!.source, "a.ts");
    assert.equal(bundles[0]!.target, "c.ts");
  });

  it("keeps only intra-cluster routed edges", () => {
    const key = new Map([
      ["x", "aa"],
      ["y", "aa"],
      ["z", "bb"],
    ]);
    const routed = filterIntraClusterEdges(
      [
        {
          id: "1",
          source: "x",
          target: "y",
          verb: "imports",
          sourceHandle: "out-0",
          targetHandle: "in-0",
          curvatureIndex: 0,
          parallelCount: 1,
        },
        {
          id: "2",
          source: "x",
          target: "z",
          verb: "imports",
          sourceHandle: "out-0",
          targetHandle: "in-0",
          curvatureIndex: 0,
          parallelCount: 1,
        },
      ],
      key,
    );
    assert.equal(routed.length, 1);
    assert.equal(routed[0]!.id, "1");
  });
});