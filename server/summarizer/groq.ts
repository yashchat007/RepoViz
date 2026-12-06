import { getGroqConfig } from "@server/config";

import { GROQ_PROMPT_OVERHEAD_TOKENS } from "./constants";
import { fetchWithLlmTimeout } from "./fetch-llm";
import { GroqFleet } from "./groq-fleet";
import {
  isGroqDailyLimitExhausted,
  paceGroqAfterResponse,
  parseGroqRateLimitHeaders,
} from "./groq-model-pool";
import { isGroqModelNotFound, resolveGroqModelList } from "./groq-models";
import {
  maxOutputTokensForBatchFileCount,
  splitBatchInHalf,
} from "./output-budget";
import { buildBatchAnalysisPrompt, buildMergeChunkPrompt } from "./prompts";
import {
  mergeBatchAnalysesWithRequest,
  parseBatchResponseFromText,
} from "./schemas";
import { estimateTokensForText } from "./token-estimate";
import type { BatchSummaryRequest, BatchSummaryResult } from "./types";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export type GroqUsageHook = (
  model: string,
  usage?: { prompt_tokens?: number; completion_tokens?: number },
) => void;

export type GroqSummarizerContext = {
  fleet: GroqFleet;
  apiKey: string;
  groqDailyLimitHit?: boolean;
  onUsage?: GroqUsageHook;
  on429?: () => void;
  onModelNotFound?: (model: string) => void;
};

export async function createGroqSummarizerContext(): Promise<GroqSummarizerContext | null> {
  const groq = getGroqConfig();
  if (!groq?.apiKey) return null;
  const models = await resolveGroqModelList(groq.apiKey, groq.models);
  return {
    apiKey: groq.apiKey,
    fleet: new GroqFleet(models),
  };
}

function isGptOssModel(model: string): boolean {
  return model.includes("gpt-oss");
}

function isGroqJsonValidateFailed(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("failed to generate json") ||
    m.includes("json_validate") ||
    m.includes("failed to validate json")
  );
}

type OpenAiChatResponse = {
  choices?: {
    message?: { content?: string };
    finish_reason?: string;
  }[];
  error?: { message?: string };
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

type GroqChatTextResult = {
  text: string;
  finishReason?: string;
};

function buildGroqRequestBody(
  model: string,
  prompt: string,
  maxOutputTokens: number,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2,
    max_tokens: maxOutputTokens,
    response_format: { type: "json_object" },
  };

  if (isGptOssModel(model)) {
    body.reasoning_effort = "low";
    body.include_reasoning = false;
    body.reasoning_format = "hidden";
  }

  return body;
}

async function groqChatText(
  ctx: GroqSummarizerContext,
  prompt: string,
  model: string,
  maxOutputTokens: number,
  options?: { jsonValidateRetryModel?: string | null },
): Promise<GroqChatTextResult> {
  const response = await fetchWithLlmTimeout(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ctx.apiKey}`,
    },
    body: JSON.stringify(buildGroqRequestBody(model, prompt, maxOutputTokens)),
  });

  const limits = parseGroqRateLimitHeaders(response.headers);
  ctx.fleet.applyHeaders(model, limits);
  const body = (await response.json()) as OpenAiChatResponse;
  const errMsg = body.error?.message ?? `Groq API error (${response.status})`;

  if (response.ok) {
    await paceGroqAfterResponse(limits);
    ctx.onUsage?.(model, body.usage);
    const text = body.choices?.[0]?.message?.content;
    if (!text) throw new Error("Groq returned empty response");
    return {
      text,
      finishReason: body.choices?.[0]?.finish_reason,
    };
  }

  if (isGroqModelNotFound(response.status, errMsg)) {
    ctx.onModelNotFound?.(model);
    ctx.fleet.markExhausted(model);
    throw new Error(`Groq model not found: ${model}`);
  }

  if (
    isGroqJsonValidateFailed(errMsg) &&
    options?.jsonValidateRetryModel &&
    options.jsonValidateRetryModel !== model
  ) {
    return groqChatText(ctx, prompt, options.jsonValidateRetryModel, maxOutputTokens, {
      jsonValidateRetryModel: null,
    });
  }

  if (response.status === 429) {
    ctx.on429?.();
    const daily = isGroqDailyLimitExhausted(response.status, errMsg, limits);
    if (daily) {
      ctx.fleet.markExhausted(model);
      if (ctx.fleet.allExhausted) ctx.groqDailyLimitHit = true;
    }
    const waitMs = (limits.retryAfterSeconds ?? 1) * 1000;
    await new Promise((r) => setTimeout(r, Math.min(waitMs, 3_000)));
    throw new Error(errMsg);
  }

  if (isGroqJsonValidateFailed(errMsg)) {
    const alt = ctx.fleet.alternateModel(model);
    if (alt) {
      return groqChatText(ctx, prompt, alt, maxOutputTokens, {
        jsonValidateRetryModel: null,
      });
    }
  }

  throw new Error(errMsg);
}

function estimateBatchTokens(
  request: BatchSummaryRequest,
  maxOutputTokens: number,
): number {
  let t = GROQ_PROMPT_OVERHEAD_TOKENS + maxOutputTokens;
  for (const f of request.files) {
    t += estimateTokensForText(f.content);
  }
  return t;
}

function toResults(
  request: BatchSummaryRequest,
  analyses: ReturnType<typeof mergeBatchAnalysesWithRequest>,
): BatchSummaryResult[] {
  return analyses.map((f) => ({
    path: f.path,
    contentSha: request.files.find((x) => x.path === f.path)?.contentSha ?? "",
    summary: f.summary,
    analysis: f.summary.trim() ? f : undefined,
  }));
}

async function groqBatchOnce(
  request: BatchSummaryRequest,
  ctx: GroqSummarizerContext,
  options?: { batchIndex?: number },
): Promise<BatchSummaryResult[]> {
  if (!request.files.length) return [];

  const batchIndex = options?.batchIndex ?? 0;
  const maxOutputTokens = maxOutputTokensForBatchFileCount(request.files.length);
  const tokenEstimate = estimateBatchTokens(request, maxOutputTokens);
  const model = await ctx.fleet.acquireAny(tokenEstimate, batchIndex);
  const altForValidate = ctx.fleet.alternateModel(model);

  const prompt = buildBatchAnalysisPrompt(request);
  const { text, finishReason } = await groqChatText(
    ctx,
    prompt,
    model,
    maxOutputTokens,
    { jsonValidateRetryModel: altForValidate },
  );

  if (finishReason === "length" && request.files.length > 1) {
    const [left, right] = splitBatchInHalf(request.files);
    const [a, b] = await Promise.all([
      groqBatchOnce({ files: left }, ctx, options),
      right.length
        ? groqBatchOnce({ files: right }, ctx, options)
        : Promise.resolve([]),
    ]);
    return [...a, ...b];
  }

  const parsed = parseBatchResponseFromText(text);
  const merged = mergeBatchAnalysesWithRequest(
    request.files.map((f) => f.path),
    parsed.files,
  );

  const missing = request.files.filter((f) => {
    const row = merged.find((m) => m.path === f.path);
    return !row?.summary?.trim();
  });

  if (missing.length === 0) {
    return toResults(request, merged);
  }

  const okResults = toResults(request, merged).filter((r) => r.analysis);

  if (missing.length < request.files.length) {
    const retryParts = chunkForParallelRetry(missing);
    const retries = await Promise.all(
      retryParts.map((part) =>
        groqBatchOnce({ files: part }, ctx, {
          batchIndex: batchIndex + 1,
        }),
      ),
    );
    const byPath = new Map(
      retries.flat().map((r) => [r.path, r] as const),
    );
    return request.files.map((f) => {
      const hit =
        byPath.get(f.path) ?? okResults.find((r) => r.path === f.path);
      return (
        hit ?? {
          path: f.path,
          contentSha: f.contentSha,
          summary: "",
          analysis: undefined,
        }
      );
    });
  }

  if (missing.length === request.files.length && request.files.length > 1) {
    const [left, right] = splitBatchInHalf(request.files);
    const [a, b] = await Promise.all([
      groqBatchOnce({ files: left }, ctx, options),
      groqBatchOnce({ files: right }, ctx, options),
    ]);
    return [...a, ...b];
  }

  return toResults(request, merged);
}

function chunkForParallelRetry<T>(items: T[]): T[][] {
  if (items.length <= 2) return [items];
  const size = 2;
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

export async function summarizeBatchWithGroq(
  request: BatchSummaryRequest,
  ctx: GroqSummarizerContext,
  options?: { batchIndex?: number },
): Promise<BatchSummaryResult[]> {
  if (!request.files?.length) return [];

  if (ctx.fleet.allExhausted) {
    ctx.groqDailyLimitHit = true;
    throw new Error("All Groq models exhausted for this run");
  }

  try {
    return await groqBatchOnce(request, ctx, options);
  } catch (e) {
    if (request.files.length > 1 && !ctx.fleet.allExhausted) {
      const [left, right] = splitBatchInHalf(request.files);
      const [a, b] = await Promise.all([
        summarizeBatchWithGroq({ files: left }, ctx, options).catch(() => []),
        summarizeBatchWithGroq({ files: right }, ctx, options).catch(() => []),
      ]);
      if (a.length + b.length > 0) return [...a, ...b];
    }
    throw e;
  }
}

export async function mergeChunkSummariesWithGroq(
  path: string,
  chunkSummaries: string[],
  ctx: GroqSummarizerContext,
): Promise<string> {
  const model = await ctx.fleet.acquireAny(900, 0);
  const prompt = buildMergeChunkPrompt(path, chunkSummaries);
  const maxOut = 400;
  const { text } = await groqChatText(ctx, prompt, model, maxOut, {
    jsonValidateRetryModel: ctx.fleet.alternateModel(model),
  });
  try {
    const o = JSON.parse(text) as { summary?: string };
    return o.summary ?? chunkSummaries.join(" ");
  } catch {
    return chunkSummaries.join(" ");
  }
}