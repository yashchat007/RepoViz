import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isToolingRepoPath, rankRepoPaths } from "./repo-paths";

describe("rankRepoPaths", () => {
  it("ranks src entry files ahead of scripts and config", () => {
    const paths = [
      "scripts/build.sh",
      "package.json",
      "README.md",
      "public/sw.js",
      "shared/foo.ts",
      "src/lib/util.ts",
      "src/app/page.tsx",
      "src/components/Button.tsx",
    ];

    const ranked = rankRepoPaths(paths);
    const first = ranked[0]!;
    const beforeScripts =
      ranked.indexOf("src/app/page.tsx") <
      ranked.indexOf("scripts/build.sh");
    const beforePackage =
      ranked.indexOf("src/components/Button.tsx") <
      ranked.indexOf("package.json");

    assert.match(first, /^src\//);
    assert.ok(beforeScripts);
    assert.ok(beforePackage);
    assert.ok(
      ranked.indexOf("scripts/build.sh") > ranked.indexOf("src/lib/util.ts"),
    );
  });
});

describe("isToolingRepoPath", () => {
  it("marks scripts and root config as tooling", () => {
    assert.equal(isToolingRepoPath("scripts/deploy.ts"), true);
    assert.equal(isToolingRepoPath("package.json"), true);
    assert.equal(isToolingRepoPath("src/app/page.tsx"), false);
  });
});