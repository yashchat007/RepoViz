import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  analyzeRequestBodySchema,
  githubRepoUrlSchema,
  normalizeGithubRepoUrl,
} from "./analyze";

describe("githubRepoUrlSchema", () => {
  it("accepts owner/repo and github urls", () => {
    assert.ok(githubRepoUrlSchema.safeParse("facebook/react").success);
    assert.ok(
      githubRepoUrlSchema.safeParse("https://github.com/facebook/react").success,
    );
  });

  it("rejects non-github hosts", () => {
    assert.ok(!githubRepoUrlSchema.safeParse("https://gitlab.com/a/b").success);
  });
});

describe("analyzeRequestBodySchema", () => {
  it("allows empty body shape", () => {
    assert.ok(analyzeRequestBodySchema.safeParse({}).success);
  });
});

describe("normalizeGithubRepoUrl", () => {
  it("wraps slug with github.com", () => {
    assert.equal(
      normalizeGithubRepoUrl("owner/repo"),
      "https://github.com/owner/repo",
    );
  });
});