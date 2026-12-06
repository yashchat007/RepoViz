import { createHash } from "node:crypto";

import {
  getCachedRepoOverview,
  setCachedRepoOverview,
} from "@server/cache/repo-overview";
import type { GeminiFileAnalysis } from "@server/summarizer/schemas";
import {
  mergeChunkSummariesWithProvider,
  type SummarizerRunContext,
} from "@server/summarizer/provider";

export function treeFingerprint(fileShas: string[]): string {
  const sorted = [...fileShas].sort();
  return createHash("sha256").update(sorted.join("\n")).digest("hex").slice(0, 24);
}

export async function buildRepoOverview(
  owner: string,
  repo: string,
  fileShas: string[],
  analyses: Map<string, GeminiFileAnalysis>,
  summarizerCtx: SummarizerRunContext | null,
): Promise<{ summary: string; bullets: string[]; fromCache: boolean }> {
  const fp = treeFingerprint(fileShas);
  const cached = await getCachedRepoOverview(owner, repo, fp);
  if (cached) {
    return { summary: cached.summary, bullets: cached.bullets, fromCache: true };
  }

  const ranked = [...analyses.values()].sort((a, b) => a.path.localeCompare(b.path));
  const bullets = ranked
    .slice(0, 5)
    .map((a) => `${a.path} — ${(a.category ?? "code").toLowerCase()}`);

  if (!summarizerCtx) {
    return {
      summary: `This repository has ${analyses.size} analyzed source files. Select any lit node for a per-file plain-English summary.`,
      bullets,
      fromCache: false,
    };
  }

  const chunks = ranked
    .slice(0, 28)
    .map((a) => `${a.path} (${a.category}): ${a.summary}`);

  try {
    const summary = await mergeChunkSummariesWithProvider(
      `${owner}/${repo} overview`,
      chunks,
      summarizerCtx,
    );

    await setCachedRepoOverview({
      owner,
      repo,
      treeFingerprint: fp,
      summary,
      bullets,
      updatedAt: new Date().toISOString(),
    });

    return { summary, bullets, fromCache: false };
  } catch {
    return {
      summary: `Analyzed ${analyses.size} files. Follow the graph left-to-right from entry components toward API and data modules.`,
      bullets,
      fromCache: false,
    };
  }
}