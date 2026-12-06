import { getAppConfig, missingKeyMessage } from "@server/config";
import type { CachedFileAnalysis } from "@server/cache/analysis";
import { getCachedAnalysis, setCachedAnalysis } from "@server/cache/analysis";
import { parseGitHubRepoUrl } from "@server/github/client";
import { fetchRepoSourceFiles } from "@server/github/ingest";
import { GitHubRateLimitError } from "@server/github";
import { resolveGitHubClientForRequest } from "@server/github/resolve-client";
import { parseSourceFile } from "@server/parser";
import { AnalyzeTimeBudget } from "@server/summarizer/analyze-time-budget";
import {
  prepareFileForSummary,
  type PreparedFileForSummary,
} from "@server/summarizer/batch";
import { GROQ_MAX_FILE_PAYLOAD_TOKENS, GROQ_PROMPT_OVERHEAD_TOKENS } from "@server/summarizer/constants";
import { getSummarizerConfig } from "@server/summarizer/gemini";
import { createGroqSummarizerContext } from "@server/summarizer/groq";
import {
  createSummarizerRunContext,
  isLiveSummarizerAvailable,
  mergeChunkSummariesWithProvider,
  summarizeBatchWithProvider,
  type SummarizerRunContext,
} from "@server/summarizer/provider";
import {
  normalizeFileAnalysis,
  type GeminiFileAnalysis,
} from "@server/summarizer/schemas";
import {
  estimateTokensForText,
  packFilesIntoTokenBatches,
  summarizeTokenBatchStats,
} from "@server/summarizer/token-estimate";
import type { SourceFileInput } from "@server/summarizer/types";
import type { RepoFileBlob } from "@server/github/ingest";
import type {
  AnalyzeFileIndexEvent,
  AnalyzeFileReadyEvent,
  AnalyzeProgressEvent,
  RepoAnalysisResult,
  SummaryProviderKind,
} from "@shared/pipeline";

import { UsageTracker } from "@server/summarizer/usage-tracker";

import { buildGraphFromAnalyses, buildPartialFileFromAnalysis } from "./build-graph";
import { buildSkeletonFileGraph } from "./build-skeleton-graph";
import { isToolingRepoPath } from "@shared/repo-paths";

import type { NotSummarizedReason } from "@shared/coverage";
import type { RepoIngestReport } from "@shared/coverage";

import { buildStaticToolingAnalysis } from "./tooling-summary";
import { buildRepoOverview } from "./repo-overview";
import {
  alignBatchResultsToFiles,
  fillMissingIndexedFiles,
} from "./file-coverage";
import {
  buildUnsummarizedFileAnalysis,
  isPlaceholderSummaryText,
} from "./unsummarized-analysis";
import { validateAndRepairAnalysis } from "./validate-analysis";

export type AnalyzeYield =
  | AnalyzeProgressEvent
  | AnalyzeFileIndexEvent
  | AnalyzeFileReadyEvent
  | RepoAnalysisResult;

function summaryBatchConcurrency(summarizerCtx: SummarizerRunContext): number {
  const n = summarizerCtx.groq?.fleet.liveModels().length ?? 1;
  return Math.max(6, n * 3);
}

const AI_LIMIT_NOTICE =
  "Free AI limit reached for today; some files are not summarized.";

function progress(
  stage: AnalyzeProgressEvent["stage"],
  message: string,
  percent: number,
  extra?: Pick<
    AnalyzeProgressEvent,
    "summaryProvider" | "summaryModel" | "batchIndex" | "batchTotal"
  >,
): AnalyzeProgressEvent {
  return { type: "progress", stage, message, percent, ...extra };
}

function formatSummarizeMessage(
  ctx: SummarizerRunContext,
  completed: number,
  total: number,
  batchNumber?: number,
): string {
  if (!isLiveSummarizerAvailable(ctx)) {
    return `mock, batch ${completed}/${total}`;
  }
  const call = ctx.lastCall;
  const provider = call?.provider ?? (ctx.groq ? "groq" : "gemini");
  const model =
    call?.model ??
    ctx.groq?.fleet.modelForBatch(0) ??
    ctx.gemini?.model ??
    "model";
  const batchPart =
    batchNumber !== undefined ? `batch ${completed}/${total}` : `batch ${completed}/${total} done`;
  return `${provider} / ${model}, ${batchPart}`;
}

export async function* analyzeRepository(
  repoUrl: string,
): AsyncGenerator<AnalyzeYield> {
  const runStartedAt = Date.now();
  const timeBudget = new AnalyzeTimeBudget();
  const appConfig = getAppConfig();
  const warnings: string[] = [];
  const usage = new UsageTracker();
  let cacheHits = 0;

  yield progress("config_check", "Checking configuration…", 2);

  const groqCtx = await createGroqSummarizerContext();
  if (groqCtx) {
    groqCtx.onUsage = (model, u) => usage.recordLlmCall("groq", model, u);
    groqCtx.on429 = (detail) => usage.recordGroq429(detail);
  }
  const geminiConfig = getSummarizerConfig();
  const summarizerCtx = createSummarizerRunContext(groqCtx, geminiConfig);
  summarizerCtx.usage = usage;
  const summarizerLive = isLiveSummarizerAvailable(summarizerCtx);

  if (!summarizerLive) {
    warnings.push(missingKeyMessage("GROQ"));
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
  let ingestReport: RepoIngestReport;
  try {
    const result = await fetchRepoSourceFiles(client, ref, { githubMode: mode });
    files = result.files;
    rateLimit = result.rateLimit;
    ingestReport = {
      mappedCount: result.ingest.mappedCount,
      eligibleInRepoCount: result.ingest.eligibleInRepoCount,
      omittedDueToIngestCap: result.ingest.omittedDueToIngestCap,
      exclusionRules: result.ingest.exclusionRules,
    };
  } catch (e) {
    if (e instanceof GitHubRateLimitError) {
      throw Object.assign(
        new Error(
          mode === "anonymous"
            ? "GitHub rate limit hit (60/hour without sign-in). Sign in with GitHub via Clerk for 5,000/hour."
            : "GitHub rate limit exceeded for your token.",
        ),
        { code: "GITHUB_RATE_LIMIT", rateLimit: e.rateLimit },
      );
    }
    throw e;
  }

  if (ingestReport.omittedDueToIngestCap.length > 0) {
    warnings.push(
      `${ingestReport.omittedDueToIngestCap.length} eligible source file(s) were not loaded (ingest cap). Increase REPOVIZ_MAX_FILES to map them.`,
    );
  }

  yield progress(
    "github_files",
    `Loaded ${files.length} source files (${ingestReport.eligibleInRepoCount} eligible in repo; binaries, lockfiles & vendor dirs excluded).`,
    28,
  );

  const filesByPath = new Map<string, RepoFileBlob>(
    files.map((f) => [f.path, f] as const),
  );
  const analyses = new Map<string, GeminiFileAnalysis>();
  const allPaths = files.map((f) => f.path);
  const streamEvents: AnalyzeYield[] = [];

  yield {
    type: "file_index",
    treePaths: allPaths,
    fileGraph: buildSkeletonFileGraph(files),
  };

  yield progress("cache_lookup", "Looking up cached summaries…", 34);

  const toSummarize: SourceFileInput[] = [];
  const preparedByPath = new Map<string, PreparedFileForSummary>();

  const graphOpts = {
    isToolingPath: isToolingRepoPath,
    allPaths,
  };

  const queueFileReady = (path: string, analysis: GeminiFileAnalysis) => {
    const blob = filesByPath.get(path);
    if (!blob) return;
    const partial = buildPartialFileFromAnalysis(blob, analysis, graphOpts);
    streamEvents.push({
      type: "file_ready",
      path,
      node: partial.node,
      inspector: partial.inspector,
      newEdges: partial.edges,
    });
  };

  for (const file of files) {
    if (isToolingRepoPath(file.path)) {
      const staticCached = await getCachedAnalysis(file.sha);
      const toolingAnalysis = staticCached
        ? normalizeFileAnalysis(
            {
              path: file.path,
              summary: staticCached.summary,
              bullets: staticCached.bullets,
              category: staticCached.category,
              connections: staticCached.connections,
              classes: staticCached.classes,
            },
            file.path,
          )
        : buildStaticToolingAnalysis(file.path, file.content, allPaths);
      analyses.set(file.path, toolingAnalysis);
      queueFileReady(file.path, toolingAnalysis);
      if (staticCached) cacheHits += 1;
      else {
        await persistCache(file.path, file.sha, toolingAnalysis);
      }
      continue;
    }

    const cached = await getCachedAnalysis(file.sha);
    if (cached && !isPlaceholderSummaryText(cached.summary)) {
      const fromCache = normalizeFileAnalysis(
        {
          path: file.path,
          summary: cached.summary,
          bullets: cached.bullets,
          category: cached.category,
          connections: cached.connections,
          classes: cached.classes,
        },
        file.path,
      );
      analyses.set(file.path, fromCache);
      queueFileReady(file.path, fromCache);
      cacheHits += 1;
    } else {
      toSummarize.push({
        path: file.path,
        content: file.content,
        contentSha: file.sha,
      });
      preparedByPath.set(file.path, prepareFileForSummary({
        path: file.path,
        content: file.content,
        contentSha: file.sha,
      }));
    }
  }

  while (streamEvents.length > 0) {
    yield streamEvents.shift()!;
  }

  const estimatePayloadTokens = (file: SourceFileInput) => {
    const prepared =
      preparedByPath.get(file.path) ?? prepareFileForSummary(file);
    return estimateTokensForText(prepared.condensed.condensed);
  };

  const batches = packFilesIntoTokenBatches(
    toSummarize,
    estimatePayloadTokens,
    GROQ_MAX_FILE_PAYLOAD_TOKENS,
  );

  const batchStats = summarizeTokenBatchStats(
    batches,
    estimatePayloadTokens,
    GROQ_PROMPT_OVERHEAD_TOKENS,
  );

  const batchTotal = batches.length;
  let summaryProvider: SummaryProviderKind | "mock" = summarizerLive
    ? groqCtx
      ? "groq"
      : "gemini"
    : "mock";

  let repoOverviewPromise: Promise<
    Awaited<ReturnType<typeof buildRepoOverview>>
  > | null = null;
  const batchProgress = { completedCount: 0 };
  const overviewThreshold = Math.max(1, Math.ceil(batchTotal * 0.65));

  const maybeStartRepoOverview = () => {
    if (repoOverviewPromise || !summarizerLive) return;
    if (batchProgress.completedCount < overviewThreshold) return;
    repoOverviewPromise = buildRepoOverview(
      ref.owner,
      ref.repo,
      files.map((f) => f.sha),
      analyses,
      summarizerCtx,
    );
  };

  const batchConcurrency = summaryBatchConcurrency(summarizerCtx);

  if (batchTotal > 0) {
    const intro = summarizerLive
      ? `${summaryProvider}: ${batchTotal} token-budgeted batches (up to ${batchConcurrency} at a time)…`
      : `No AI keys — ${batchTotal} batches will stay not summarized…`;
    yield progress("summarize", intro, 36, { batchTotal });

    let launchIndex = 0;
    let completedCount = 0;
    const active: Promise<{ batchIndex: number }>[] = [];
    const skippedForBudget = new Set<number>();

    const removeFromActive = (p: Promise<{ batchIndex: number }>) => {
      const idx = active.indexOf(p);
      if (idx >= 0) active.splice(idx, 1);
    };

    const applyTimeBudgetSkips = () => {
      if (!timeBudget.isNearExhausted()) return;
      while (launchIndex < batchTotal) {
        if (!skippedForBudget.has(launchIndex)) {
          skippedForBudget.add(launchIndex);
          applyUnsummarizedForBatch(
            batches[launchIndex]!,
            preparedByPath,
            allPaths,
            analyses,
            "time_budget",
            queueFileReady,
          );
        }
        launchIndex += 1;
      }
    };

    const launch = (batchIndex: number) => {
      const batch = batches[batchIndex]!;
      const task = summarizeOneBatch({
        batch,
        batchIndex,
        summarizerLive,
        summarizerCtx,
        allPaths,
        analyses,
        preparedByPath,
        warnings,
        queueFileReady,
      }).then(() => ({ batchIndex }));
      active.push(task);
      task.finally(() => removeFromActive(task));
      return task;
    };

    while (launchIndex < batchTotal || active.length > 0) {
      applyTimeBudgetSkips();

      while (
        active.length < batchConcurrency &&
        launchIndex < batchTotal &&
        timeBudget.shouldScheduleMoreBatches()
      ) {
        if (!skippedForBudget.has(launchIndex)) {
          launch(launchIndex);
        }
        launchIndex += 1;
      }

      if (active.length === 0) {
        applyTimeBudgetSkips();
        break;
      }

      const { batchIndex: finishedIndex } = await Promise.race(active);
      while (streamEvents.length > 0) {
        yield streamEvents.shift()!;
      }
      completedCount += 1;
      batchProgress.completedCount = completedCount;
      if (summarizerCtx.lastCall) {
        summaryProvider = summarizerCtx.lastCall.provider;
      }
      const batchPct = 35 + Math.floor((completedCount / batchTotal) * 48);
      yield progress(
        "summarize",
        formatSummarizeMessage(summarizerCtx, completedCount, batchTotal),
        batchPct,
        {
          summaryProvider:
            summaryProvider === "mock" ? undefined : summaryProvider,
          summaryModel: summarizerCtx.lastCall?.model,
          batchIndex: completedCount,
          batchTotal,
        },
      );
      maybeStartRepoOverview();
      void finishedIndex;
    }

    if (!repoOverviewPromise && summarizerLive) {
      repoOverviewPromise = buildRepoOverview(
        ref.owner,
        ref.repo,
        files.map((f) => f.sha),
        analyses,
        summarizerCtx,
      );
    }

    if (skippedForBudget.size > 0) {
      warnings.push(
        "Analysis time budget reached; remaining files are not summarized.",
      );
    }
  }

  if (summarizerCtx.aiLimitNotice) {
    if (!warnings.includes(AI_LIMIT_NOTICE)) {
      warnings.push(AI_LIMIT_NOTICE);
    }
  }

  const coverageGapReason: NotSummarizedReason = summarizerCtx.aiLimitNotice
    ? "ai_limit"
    : summarizerLive
      ? "summarizer_error"
      : "no_api_key";
  const coverageFilled = fillMissingIndexedFiles(
    files,
    analyses,
    allPaths,
    coverageGapReason,
  );
  for (const analysis of coverageFilled) {
    const blob = filesByPath.get(analysis.path);
    if (blob) {
      queueFileReady(analysis.path, analysis);
    }
  }
  while (streamEvents.length > 0) {
    yield streamEvents.shift()!;
  }
  if (coverageFilled.length > 0) {
    console.warn("[repoviz] Filled missing indexed files after summarize", {
      count: coverageFilled.length,
      paths: coverageFilled.map((a) => a.path),
    });
  }

  yield progress("graph_build", "Building file and class graphs…", 88);

  const built = buildGraphFromAnalyses(files, analyses, {
    isToolingPath: isToolingRepoPath,
  });
  const validated = validateAndRepairAnalysis({
    files,
    treePaths: allPaths,
    fileGraph: built.fileGraph,
    inspectors: built.inspectors,
    analyses,
  });
  if (validated.warnings.length > 0) {
    warnings.push(...validated.warnings);
    console.warn("[repoviz] Post-analysis validation", validated.warnings);
  }
  const { fileGraph, classGraphs, inspectors } = {
    fileGraph: validated.fileGraph,
    classGraphs: built.classGraphs,
    inspectors: built.inspectors,
  };

  const repoOverview = repoOverviewPromise
    ? await repoOverviewPromise
    : await buildRepoOverview(
        ref.owner,
        ref.repo,
        files.map((f) => f.sha),
        analyses,
        summarizerLive ? summarizerCtx : null,
      );

  yield progress("layout", "Finalizing layout…", 92);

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
      geminiMode: summarizerLive ? "live" : "mock",
      summaryProvider,
      cacheEnabled: appConfig.upstash.configured,
      warnings,
      repoOverview,
      rateLimit: rateLimit
        ? { remaining: rateLimit.remaining, limit: rateLimit.limit }
        : undefined,
      tokenEstimates: {
        batches: batchStats.batchCount,
        avgTokensPerFile: batchStats.avgTokensPerFile,
        totalEstimatedInputTokens: batchStats.totalEstimatedInputTokens,
        maxBatchTokens: batchStats.maxBatchTokens,
      },
      ingest: ingestReport,
      coverage: {
        mapped: validated.mapped,
        summarized: validated.summarized,
        eligibleInRepo: ingestReport.eligibleInRepoCount,
        ingestCapOmitted: ingestReport.omittedDueToIngestCap.length,
        validationWarnings: validated.warnings,
      },
    },
  };

  usage.repoOverviewFromCache = repoOverview.fromCache;
  usage.logLine({
    filesTotal: files.length,
    cacheHits,
    durationMs: Date.now() - runStartedAt,
    provider: summaryProvider === "mock" ? "mock" : summaryProvider,
    model: summarizerCtx.lastCall?.model ?? "n/a",
    repoOverviewFromCache: repoOverview.fromCache,
  });

  yield progress("done", "Analysis complete.", 100);
  yield result;
}

function applyUnsummarizedForBatch(
  batch: SourceFileInput[],
  preparedByPath: Map<string, PreparedFileForSummary>,
  allPaths: string[],
  analyses: Map<string, GeminiFileAnalysis>,
  reason: NotSummarizedReason,
  queueFileReady: (path: string, analysis: GeminiFileAnalysis) => void,
) {
  for (const input of batch) {
    const p = preparedByPath.get(input.path);
    const content = p?.input.content ?? input.content;
    const placeholder = buildUnsummarizedFileAnalysis(
      input.path,
      content,
      allPaths,
      reason,
    );
    analyses.set(input.path, placeholder);
    queueFileReady(input.path, placeholder);
  }
}

async function summarizeOneBatch({
  batch,
  batchIndex,
  summarizerLive,
  summarizerCtx,
  allPaths,
  analyses,
  preparedByPath,
  warnings,
  queueFileReady,
}: {
  batch: SourceFileInput[];
  batchIndex: number;
  summarizerLive: boolean;
  summarizerCtx: SummarizerRunContext;
  allPaths: string[];
  analyses: Map<string, GeminiFileAnalysis>;
  preparedByPath: Map<string, PreparedFileForSummary>;
  warnings: string[];
  queueFileReady: (path: string, analysis: GeminiFileAnalysis) => void;
}): Promise<void> {
  const prepared = batch.map(
    (f) => preparedByPath.get(f.path) ?? prepareFileForSummary(f),
  );

  if (summarizerLive) {
    try {
      const request = {
        files: await Promise.all(
          prepared.map(async (p) => {
            if (p.chunks.length > 1) {
              const chunkSummaries = await Promise.all(
                p.chunks.map((chunk) =>
                  summarizeBatchWithProvider(
                    {
                      files: [{ ...p.input, content: chunk }],
                    },
                    summarizerCtx,
                    { batchIndex },
                  ).then((one) => one[0]?.summary ?? ""),
                ),
              );
              const merged = await mergeChunkSummariesWithProvider(
                p.input.path,
                chunkSummaries,
                summarizerCtx,
              );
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

      const rawResults = await summarizeBatchWithProvider(request, summarizerCtx, {
        batchIndex,
      });
      const results = alignBatchResultsToFiles(batch, rawResults);
      for (const r of results) {
        let analysisSource = r.analysis;
        if (!analysisSource) {
          const blob = batch.find((b) => b.path === r.path);
          const retry = await summarizeBatchWithProvider(
            {
              files: [
                {
                  path: r.path,
                  content: blob?.content ?? "",
                  contentSha: r.contentSha,
                },
              ],
            },
            summarizerCtx,
            { batchIndex: batchIndex + 10_000 + results.indexOf(r) },
          );
          analysisSource = retry[0]?.analysis;
          if (!analysisSource && summarizerCtx.gemini) {
            const gemOnly = await summarizeBatchWithProvider(
              {
                files: [
                  {
                    path: r.path,
                    content: blob?.content ?? "",
                    contentSha: r.contentSha,
                  },
                ],
              },
              { ...summarizerCtx, groq: null },
              { batchIndex: batchIndex + 20_000 },
            );
            analysisSource = gemOnly[0]?.analysis;
          }
        }
        const blob = batch.find((b) => b.path === r.path);
        const fallback = buildUnsummarizedFileAnalysis(
          r.path,
          blob?.content ?? "",
          allPaths,
          "summarizer_error",
        );
        const analysis = normalizeFileAnalysis(analysisSource ?? fallback, r.path);
        await enrichWithParser(analysis, blob?.content ?? "");
        analyses.set(r.path, analysis);
        if (analysisSource) {
          await persistCache(r.path, r.contentSha, analysis);
        }
        queueFileReady(r.path, analysis);
      }
    } catch (e) {
      console.error("[repoviz] Summary batch failed", { batchIndex, error: e });
      if (summarizerCtx.aiLimitNotice) {
        if (!warnings.includes(AI_LIMIT_NOTICE)) {
          warnings.push(AI_LIMIT_NOTICE);
        }
      } else {
        warnings.push(`AI summarizer failed for a batch; those files are not summarized.`);
      }
      for (const p of prepared) {
        const reason: NotSummarizedReason = summarizerCtx.aiLimitNotice
          ? "ai_limit"
          : "summarizer_error";
        const placeholder = buildUnsummarizedFileAnalysis(
          p.input.path,
          p.input.content,
          allPaths,
          reason,
        );
        await enrichWithParser(placeholder, p.input.content);
        analyses.set(p.input.path, placeholder);
        queueFileReady(p.input.path, placeholder);
      }
    }
    return;
  }

  for (const p of prepared) {
    const placeholder = buildUnsummarizedFileAnalysis(
      p.input.path,
      p.input.content,
      allPaths,
      "no_api_key",
    );
    await enrichWithParser(placeholder, p.input.content);
    analyses.set(p.input.path, placeholder);
    queueFileReady(p.input.path, placeholder);
  }
}

async function enrichWithParser(
  analysis: GeminiFileAnalysis,
  content: string,
): Promise<void> {
  Object.assign(analysis, normalizeFileAnalysis(analysis, analysis.path));
  const parsed = await parseSourceFile(analysis.path, content);
  const symbols = parsed.symbols ?? [];
  if (analysis.classes.length === 0 && symbols.length > 0) {
    analysis.classes = symbols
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
  if (isPlaceholderSummaryText(analysis.summary)) return;
  const extra = analysis as GeminiFileAnalysis & { notSummarizedReason?: NotSummarizedReason };
  if (extra.notSummarizedReason) return;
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