import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  maxOutputTokensForBatchFileCount,
  splitBatchInHalf,
} from "./output-budget";

describe("maxOutputTokensForBatchFileCount", () => {
  it("scales ~275 tokens per file with floor and ceiling", () => {
    assert.equal(maxOutputTokensForBatchFileCount(1), 400);
    assert.equal(maxOutputTokensForBatchFileCount(4), 1100);
    assert.ok(maxOutputTokensForBatchFileCount(40) <= 4096);
  });
});

describe("splitBatchInHalf", () => {
  it("splits evenly for truncation retries", () => {
    const [a, b] = splitBatchInHalf([1, 2, 3, 4, 5]);
    assert.deepEqual(a, [1, 2, 3]);
    assert.deepEqual(b, [4, 5]);
  });

  it("returns single-item batch when only one file", () => {
    const [a, b] = splitBatchInHalf(["only"]);
    assert.deepEqual(a, ["only"]);
    assert.deepEqual(b, []);
  });
});