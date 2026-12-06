import { getCachedAnalysis, setCachedAnalysis } from "@server/cache/analysis";
import type { CachedFileAnalysis } from "@server/cache/analysis";
import { fetchRepoSourceFiles } from "@server/github/ingest";
import { parseGitHubRepoUrl } from "@server/github/client";
import { resolveGitHubClientForRequest } from "@server/github/resolve-client";
import { parseSourceFile } from "@server/parser";
import { prepareFileForSummary } from "@server/summarizer/batch";
import { getSummarizerConfig } from "@server/summarizer/gemini";
import { createGroqSummarizerContext } from "@server/summarizer/groq";
import {
  createSummarizerRunContext,
  isLiveSummarizerAvailable,
  summarizeBatchWithProvider,
} from "@server/summarizer/provider";
import { normalizeFileAnalysis, type GeminiFileAnalysis } from "@server/summarizer/schemas";
import { isToolingRepoPath } from "@shared/repo-paths";

import { buildStaticToolingAnalysis } from "./tooling-summary";
import { buildUnsummarizedFileAnalysis, isPlaceholderSummaryText } from "./unsummarized-analysis";

export async function summarizeSingleRepoFile(
  repoUrl: string,
  path: string,
): Promise<{
  analysis: GeminiFileAnalysis;
  file: import("@server/github/ingest").RepoFileBlob;
  allPaths: string[];
  summarized: boolean;
}> {
  const ref = parseGitHubRepoUrl(repoUrl);
  const { client, mode } = await resolveGitHubClientForRequest();
  const { files } = await fetchRepoSourceFiles(client, ref, { githubMode: mode });
  const file = files.find((f) => f.path === path);
  if (!file) {
    throw Object.assign(new Error(`File not in mapped repo set: ${path}`), { code: "NOT_MAPPED" });
  }

  const allPaths = files.map((f) => f.path);

  if (isToolingRepoPath(file.path)) {
    const analysis = buildStaticToolingAnalysis(file.path, file.content, allPaths);
    await persistIfLive(analysis, file.sha);
    return { analysis, file, allPaths, summarized: true };
  }

  const cached = await getCachedAnalysis(file.sha);
  if (cached && !isPlaceholderSummaryText(cached.summary)) {
    const analysis = normalizeFileAnalysis(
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
    return { analysis, file, allPaths, summarized: true };
  }

  const groqCtx = await createGroqSummarizerContext();
  const geminiConfig = getSummarizerConfig();
  const summarizerCtx = createSummarizerRunContext(groqCtx, geminiConfig);
  if (!isLiveSummarizerAvailable(summarizerCtx)) {
    const analysis = buildUnsummarizedFileAnalysis(file.path, file.content, allPaths, "no_api_key");
    return { analysis, file, allPaths, summarized: false };
  }

  const prepared = prepareFileForSummary({
    path: file.path,
    content: file.content,
    contentSha: file.sha,
  });

  const results = await summarizeBatchWithProvider(
    {
      files: [
        {
          path: file.path,
          content: prepared.condensed.condensed,
          contentSha: file.sha,
        },
      ],
    },
    summarizerCtx,
    { batchIndex: 0 },
  );

  const raw = results[0]?.analysis;
  if (!raw) {
    const reason = summarizerCtx.aiLimitNotice ? "ai_limit" : "summarizer_error";
    const analysis = buildUnsummarizedFileAnalysis(file.path, file.content, allPaths, reason);
    return { analysis, file, allPaths, summarized: false };
  }

  const analysis = normalizeFileAnalysis(raw, file.path);
  const parsed = await parseSourceFile(file.path, file.content);
  const symbols = parsed.symbols ?? [];
  if (analysis.classes.length === 0 && symbols.length > 0) {
    analysis.classes = symbols
      .filter((s) => s.kind === "class" || s.kind === "function")
      .slice(0, 12)
      .map((s) => ({
        name: s.name,
        description: `Parsed symbol (${s.kind})`,
        calls: [],
      }));
  }

  await persistIfLive(analysis, file.sha);
  return { analysis, file, allPaths, summarized: true };
}

async function persistIfLive(analysis: GeminiFileAnalysis, contentSha: string): Promise<void> {
  if (isPlaceholderSummaryText(analysis.summary)) return;
  const entry: CachedFileAnalysis = {
    path: analysis.path,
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