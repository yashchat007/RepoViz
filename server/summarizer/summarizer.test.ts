import assert from "node:assert/strict";
import test from "node:test";

import { AnalyzeTimeBudget } from "./analyze-time-budget";
import { GroqModelPool, isGroqDailyLimitExhausted } from "./groq-model-pool";
import {
  estimateTokensFromChars,
  packFilesIntoTokenBatches,
} from "./token-estimate";
import type { SourceFileInput } from "./types";
import { GROQ_MAX_FILE_PAYLOAD_TOKENS } from "./constants";

test("estimateTokensFromChars uses chars/4 ceiling", () => {
  assert.equal(estimateTokensFromChars(0), 0);
  assert.equal(estimateTokensFromChars(4), 1);
  assert.equal(estimateTokensFromChars(5), 2);
});

test("packFilesIntoTokenBatches respects payload budget", () => {
  const files: SourceFileInput[] = [
    { path: "a.ts", content: "x".repeat(400), contentSha: "1" },
    { path: "b.ts", content: "y".repeat(400), contentSha: "2" },
    { path: "c.ts", content: "z".repeat(4000), contentSha: "3" },
  ];

  const estimate = (f: SourceFileInput) => estimateTokensFromChars(f.content.length);
  const batches = packFilesIntoTokenBatches(files, estimate, 500);

  assert.equal(batches.length, 2);
  assert.deepEqual(
    batches.map((b) => b.map((f) => f.path)),
    [["a.ts", "b.ts"], ["c.ts"]],
  );
});

test("GroqModelPool rotates and marks daily exhaustion", () => {
  const pool = new GroqModelPool(["m1", "m2", "m3"]);
  assert.equal(pool.currentModel, "m1");
  pool.markCurrentExhaustedForDay();
  assert.equal(pool.currentModel, "m2");
  pool.markCurrentExhaustedForDay();
  pool.markCurrentExhaustedForDay();
  assert.equal(pool.currentModel, null);
  assert.equal(pool.allExhausted, true);
});

test("isGroqDailyLimitExhausted detects RPD messaging", () => {
  assert.equal(
    isGroqDailyLimitExhausted(429, "Rate limit exceeded for requests per day", {}),
    true,
  );
  assert.equal(
    isGroqDailyLimitExhausted(429, "slow down", { remainingTokens: 100 }),
    false,
  );
});

test("AnalyzeTimeBudget stops scheduling near limit", () => {
  const start = 1_000_000;
  const budget = new AnalyzeTimeBudget(start, 10_000);
  assert.equal(budget.shouldScheduleMoreBatches(start + 1_000, 2_000), true);
  assert.equal(budget.shouldScheduleMoreBatches(start + 9_000, 2_000), false);
});

test("graphite-scale token packing snapshot", () => {
  const fileCount = 48;
  const avgChars = 900;
  const files: SourceFileInput[] = Array.from({ length: fileCount }, (_, i) => ({
    path: `src/file-${i}.tsx`,
    content: "import x\n".repeat(20) + "export function f() {}\n".repeat(10) + " ".repeat(avgChars),
    contentSha: `sha-${i}`,
  }));

  const estimate = (f: SourceFileInput) => estimateTokensFromChars(f.content.length);
  const batches = packFilesIntoTokenBatches(
    files,
    estimate,
    GROQ_MAX_FILE_PAYLOAD_TOKENS,
  );

  assert.ok(batches.length >= 4);
  assert.ok(estimateTokensFromChars(avgChars) < 300);
});