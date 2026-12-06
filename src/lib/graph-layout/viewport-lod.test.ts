import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  initialViewportLod,
  LOD_ZOOM_COMPACT,
  LOD_ZOOM_FULL,
  nextViewportLod,
} from "./viewport-lod";

describe("viewport LOD hysteresis", () => {
  it("starts compact below full threshold and full above", () => {
    assert.equal(initialViewportLod(LOD_ZOOM_FULL - 0.01), "compact");
    assert.equal(initialViewportLod(LOD_ZOOM_FULL), "full");
  });

  it("does not flicker inside the band", () => {
    let lod = initialViewportLod(0.5);
    assert.equal(lod, "compact");
    lod = nextViewportLod(lod, 0.52);
    assert.equal(lod, "compact");
    lod = nextViewportLod(lod, 0.56);
    assert.equal(lod, "compact");
    lod = nextViewportLod(lod, LOD_ZOOM_FULL);
    assert.equal(lod, "full");
    lod = nextViewportLod(lod, 0.5);
    assert.equal(lod, "full");
    lod = nextViewportLod(lod, LOD_ZOOM_COMPACT);
    assert.equal(lod, "compact");
  });
});