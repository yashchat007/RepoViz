import { getAppConfig, missingKeyMessage } from "@server/config";
import type { CachedFileAnalysis } from "@server/cache/analysis";
import { getCachedAnalysis, setCachedAnalysis } from "@server/cache/analysis";
import { parseGitHubRepoUrl } from "@server/github/client";
import { fetchRepoSourceFiles } from "@server/github/ingest";
import { GitHubRateLimitError } from "@server/github";
import { resolveGitHubClientForRequest } from "@server/github/resolve-client";
import { parseSourceFile } from "@server/parser";
import {
  chunkFilesForBatching,
  prepareFileForSummary,
} from "@server/summarizer/batch";
import { getSummarizerConfig, mergeChunkSummaries, summarizeBatchWithGemini } from "@server/summarizer/gemini";
import type { GeminiFileAnalysis } from "@server/summarizer/schemas";
import type { SourceFileInput } from "@server/summarizer/types";
import type {
  AnalyzeProgressEvent,
  RepoAnalysisResult,
} from "@shared/pipeline";

import { buildGraphFromAnalyses } from "./build-graph";
import { buildMockFileAnalysis } from "./mock-summary";

export type AnalyzeYield = AnalyzeProgressEvent | RepoAnalysisResult;

/** Parallel Gemini/mock summary batches (keep ≤5 to avoid rate spikes). */
const SUMMARY_BATCH_CONCURRENCY = 4;

function progress(
  stage: AnalyzeProgressEvent["stage"],
  message: string,
  percent: number,
): AnalyzeProgressEvent {
  return { type: "progress", stage, message, percent };
}

export async function* analyzeRepository(
  repoUrl: string,
): AsyncGenerator<AnalyzeYield> {
  const appConfig = getAppConfig();
  const warnings: string[] = [];

  yield progress("config_check", "Checking configuration…", 2);

  if (!appConfig.gemini.configured) {
    warnings.push(missingKeyMessage("GEMINI"));
  }
  if (!appConfig.upstash.configured) {
    warnings.push(missingKeyMessage("UPSTASH_REDIS"));
  }

  const ref = parseGitHubRepoUrl(repoUrl);
  const { client, mode, warnings: ghWarnings } = await resolveGitHubClientForRequest();
  warnings.push(...ghWarnings);

  yield progress("github_tree", `Fetching tree for ${ref.owner}/${ref.repo}…`, 10);

  let files;
  let rateLimit;
  try {
    const result = await fetchRepoSourceFiles(client, ref);
    files = result.files;
    rateLimit = result.rateLimit;
  } catch (e) {
    if (e instanceof GitHubRateLimitError) {
      throw Object.assign(new Error(
        mode === "anonymous"
          ? "GitHub rate limit hit (60/hour without sign-in). Sign in with GitHub via Clerk for 5,000/hour."
          : "GitHub rate limit exceeded for your token.",
      ), { code: "GITHUB_RATE_LIMIT", rateLimit: e.rateLimit });
    }
    throw e;
  }

  yield progress(
    "github_files",
    `Loaded ${files.length} source files (skipping binaries & lockfiles).`,
    28,
  );

  const geminiLive = Boolean(getSummarizerConfig());
  const analyses = new Map<string, GeminiFileAnalysis>();
  const allPaths = files.map((f) => f.path);

  yield progress("cache_lookup", "Looking up cached summaries…", 34);

  const toSummarize: SourceFileInput[] = [];

  for (const file of files) {
    const cached = await getCachedAnalysis(file.sha);
    if (cached) {
      analyses.set(file.path, {
        path: file.path,
        summary: cached.summary,
        bullets: cached.bullets,
        category: cached.category ?? "CODE",
        connections: cached.connections,
        classes: cached.classes,
      });
    } else {
      toSummarize.push({
        path: file.path,
        content: file.content,
        contentSha: file.sha,
      });
    }
  }

  const batches = chunkFilesForBatching(
    toSummarize,
    appConfig.limits.summarizerBatchSize,
  );

  const batchTotal = batches.length;
  if (batchTotal > 0) {
    yield progress(
      "summarize",
      geminiLive
        ? `Gemini: ${batchTotal} batches (up to ${SUMMARY_BATCH_CONCURRENCY} at a time)…`
        : `Generating mock summaries: ${batchTotal} batches…`,
      36,
    );

    let launchIndex = 0;
    let completedCount = 0;
    const active: Promise<{ batchIndex: number }>[] = [];

    const removeFromActive = (p: Promise<{ batchIndex: number }>) => {
      const idx = active.indexOf(p);
      if (idx >= 0) {
        active.splice(idx, 1);
      }
    };

    const launch = (batchIndex: number) => {
      const batch = batches[batchIndex]!;
      const task = summarizeOneBatch({
        batch,
        batchIndex,
        geminiLive,
        allPaths,
        analyses,
        warnings,
      }).then(() => ({ batchIndex }));
      active.push(task);
      task.finally(() => removeFromActive(task));
      return task;
    };

    while (launchIndex < batchTotal || active.length > 0) {
      while (active.length < SUMMARY_BATCH_CONCURRENCY && launchIndex < batchTotal) {
        launch(launchIndex);
        launchIndex += 1;
      }

      if (active.length === 0) {
        break;
      }

      const { batchIndex: finishedIndex } = await Promise.race(active);
      completedCount += 1;
      const batchPct = 35 + Math.floor((completedCount / batchTotal) * 48);
      yield progress(
        "summarize",
        geminiLive
          ? `Gemini batch ${completedCount}/${batchTotal} done (#${finishedIndex + 1})`
          : `Mock batch ${completedCount}/${batchTotal} done (#${finishedIndex + 1})`,
        batchPct,
      );
    }
  }

  yield progress("graph_build", "Building file and class graphs…", 88);

  const { fileGraph, classGraphs, inspectors } = buildGraphFromAnalyses(
    files,
    analyses,
    { isMock: !geminiLive },
  );

  const result: RepoAnalysisResult = {
    type: "result",
    fileGraph,
    classGraphs,
    inspectors,
    treePaths: allPaths,
    meta: {
      repoUrl,
      owner: ref.owner,
      repo: ref.repo,
      githubAuth: mode === "oauth" ? "oauth" : "anonymous",
      geminiMode: geminiLive ? "live" : "mock",
      cacheEnabled: appConfig.upstash.configured,
      warnings,
      rateLimit: rateLimit
        ? { remaining: rateLimit.remaining, limit: rateLimit.limit }
        : undefined,
    },
  };

  yield progress("done", "Analysis complete.", 100);
  yield result;
}

async function summarizeOneBatch({
  batch,
  batchIndex,
  geminiLive,
  allPaths,
  analyses,
  warnings,
}: {
  batch: SourceFileInput[];
  batchIndex: number;
  geminiLive: boolean;
  allPaths: string[];
  analyses: Map<string, GeminiFileAnalysis>;
  warnings: string[];
}): Promise<void> {
  const prepared = batch.map(prepareFileForSummary);

  if (geminiLive) {
    try {
      const request = {
        files: await Promise.all(
          prepared.map(async (p) => {
            if (p.chunks.length > 1) {
              const chunkSummaries: string[] = [];
              for (const chunk of p.chunks) {
                const one = await summarizeBatchWithGemini({
                  files: [
                    {
                      ...p.input,
                      content: chunk,
                    },
                  ],
                });
                chunkSummaries.push(one[0]?.summary ?? "");
              }
              const merged = await mergeChunkSummaries(p.input.path, chunkSummaries);
              return {
                ...p.input,
                content: `${merged}\n\n${p.condensed.condensed}`,
              };
            }
            return {
              ...p.input,
              content: p.condensed.condensed,
            };
          }),
        ),
      };

      const results = await summarizeBatchWithGemini(request);
      for (const r of results) {
        const analysis =
          r.analysis ??
          buildMockFileAnalysis(r.path, "", r.contentSha, allPaths, "gemini_error");
        await enrichWithParser(analysis, batch.find((b) => b.path === r.path)?.content ?? "");
        analyses.set(r.path, analysis);
        await persistCache(r.path, r.contentSha, analysis);
      }
    } catch (e) {
      console.error("[repoviz] Gemini batch failed", { batchIndex, error: e });
      warnings.push(
        `Gemini failed for a batch: ${e instanceof Error ? e.message : "unknown"}. Using mock summaries for that batch.`,
      );
      for (const p of prepared) {
        const mock = buildMockFileAnalysis(
          p.input.path,
          p.input.content,
          p.input.contentSha,
          allPaths,
          "gemini_error",
        );
        await enrichWithParser(mock, p.input.content);
        analyses.set(p.input.path, mock);
      }
    }
    return;
  }

  for (const p of prepared) {
    const mock = buildMockFileAnalysis(
      p.input.path,
      p.input.content,
      p.input.contentSha,
      allPaths,
      "no_api_key",
    );
    await enrichWithParser(mock, p.input.content);
    analyses.set(p.input.path, mock);
  }
}

async function enrichWithParser(
  analysis: GeminiFileAnalysis,
  content: string,
): Promise<void> {
  const parsed = await parseSourceFile(analysis.path, content);
  if (analysis.classes.length === 0 && parsed.symbols.length > 0) {
    analysis.classes = parsed.symbols
      .filter((s) => s.kind === "class" || s.kind === "function")
      .slice(0, 12)
      .map((s) => ({
        name: s.name,
        description: `Parsed symbol (${s.kind}) via tree-sitter stub`,
        calls: [],
      }));
  }
}

async function persistCache(
  path: string,
  contentSha: string,
  analysis: GeminiFileAnalysis,
): Promise<void> {
  const entry: CachedFileAnalysis = {
    path,
    contentSha,
    summary: analysis.summary,
    bullets: analysis.bullets,
    category: analysis.category,
    connections: analysis.connections,
    classes: analysis.classes,
    updatedAt: new Date().toISOString(),
  };
  await setCachedAnalysis(entry);
}