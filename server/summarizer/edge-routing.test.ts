import assert from "node:assert/strict";
import test from "node:test";

import { routeFileEdges } from "../../src/lib/graph/assign-edge-handles.ts";
import { edgeSentence } from "../../src/lib/graph/edge-styles.ts";

test("edgeSentence reads as directional plain text", () => {
  assert.equal(
    edgeSentence("src/App.tsx", "src/components/Toast.tsx", "imports"),
    "App.tsx imports Toast.tsx",
  );
});

test("routeFileEdges assigns distinct handles for parallel edges", () => {
  const routed = routeFileEdges([
    { id: "a", source: "x", target: "y", verb: "imports" },
    { id: "b", source: "x", target: "z", verb: "imports" },
  ]);
  assert.equal(routed[0]!.sourceHandle, "out-0");
  assert.equal(routed[1]!.sourceHandle, "out-1");
});