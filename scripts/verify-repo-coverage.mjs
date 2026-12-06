#!/usr/bin/env node
/**
 * Prints ingest + coverage stats for a repo URL (uses local .env keys if present).
 * Usage: node scripts/verify-repo-coverage.mjs https://github.com/yashchat007/graphite
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const repoUrl = process.argv[2];
if (!repoUrl) {
  console.error("Usage: node scripts/verify-repo-coverage.mjs <repoUrl>");
  process.exit(1);
}

async function main() {
  await import("tsx/esm");
  const { analyzeRepository } = await import("../server/pipeline/analyze-repo.ts");

  let result;
  for await (const event of analyzeRepository(repoUrl)) {
    if (event.type === "result") result = event;
  }
  if (!result) {
    console.error("No result event");
    process.exit(2);
  }
  const { meta, treePaths, fileGraph } = result;
  const cov = meta.coverage;
  const ingest = meta.ingest;
  console.log(JSON.stringify({
    repo: `${meta.owner}/${meta.repo}`,
    treePaths: treePaths.length,
    graphNodes: fileGraph.nodes.length,
    graphEdges: fileGraph.edges.length,
    coverageLine: cov ? `${cov.mapped}/${cov.mapped} mapped, ${cov.summarized} summarized` : null,
    eligibleInRepo: ingest?.eligibleInRepoCount,
    ingestCapOmitted: ingest?.omittedDueToIngestCap?.length ?? 0,
    validationWarnings: cov?.validationWarnings ?? [],
    exclusionRules: ingest?.exclusionRules,
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});