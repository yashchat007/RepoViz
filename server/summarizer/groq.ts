import { getGroqConfig } from "@server/config";

import {
  GROQ_MAX_OUTPUT_TOKENS,
  GROQ_PROMPT_OVERHEAD_TOKENS,
} from "./constants";
import { fetchWithLlmTimeout } from "./fetch-llm";
import { GroqFleet } from "./groq-fleet";
import {
  isGroqDailyLimitExhausted,
  paceGroqAfterResponse,
  parseGroqRateLimitHeaders,
} from "./groq-model-pool";
import { isGroqModelNotFound, resolveGroqModelList } from "./groq-models";
import { buildBatchAnalysisPrompt, buildMergeChunkPrompt } from "./prompts";
import {
  mergeBatchAnalysesWithRequest,
  parseGeminiBatchResponse,
  salvageJsonObject,
} from "./schemas";
import {
  estimateTokensForText,
} from "./token-estimate";
import type { BatchSummaryRequest, BatchSummaryResult } from "./types";

const GROQ_JSON_PARSE_RETRIES = 1;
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

function isJsonParseError(error: unknown): boolean {
  if (error instanceof SyntaxError) return true;
  if (error instanceof Error) {
    const m = error.message.toLowerCase();
    return (
      m.includes("json") ||
      m.includes("unterminated") ||
      m.includes("unexpected token") ||
      m.includes("failed to validate json")
    );
  }
  return false;
}

type OpenAiChatResponse = {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

async function groqChatJson(
  ctx: GroqSummarizerContext,
  prompt: string,
  model: string,
  maxOutputTokens = GROQ_MAX_OUTPUT_TOKENS,
): Promise<unknown> {
  let lastError: Error | undefined;

  for (let parseAttempt = 0; parseAttempt <= GROQ_JSON_PARSE_RETRIES; parseAttempt++) {
    try {
      const text = await groqChatText(ctx, prompt, model, maxOutputTokens);
      try {
        return JSON.parse(text) as unknown;
      } catch {
        const salvaged = salvageJsonObject(text);
        if (salvaged) return salvaged;
        throw new SyntaxError("Groq returned non-JSON content");
      }
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (isJsonParseError(e) && parseAttempt < GROQ_JSON_PARSE_RETRIES) {
        console.warn("[repoviz] Groq JSON parse failed; retrying once", {
          model,
          message: lastError.message,
        });
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new Error("Groq JSON parse failed");
}

async function groqChatText(
  ctx: GroqSummarizerContext,
  prompt: string,
  model: string,
  maxOutputTokens: number,
): Promise<string> {
  const response = await fetchWithLlmTimeout(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ctx.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      max_tokens: maxOutputTokens,
      response_format: { type: "json_object" },
    }),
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
    return text;
  }

  if (isGroqModelNotFound(response.status, errMsg)) {
    ctx.onModelNotFound?.(model);
    ctx.fleet.markExhausted(model);
    throw new Error(`Groq model not found: ${model}`);
  }

  if (response.status === 429) {
    ctx.on429?.();
    const daily = isGroqDailyLimitExhausted(response.status, errMsg, limits);
    if (daily) {
      ctx.fleet.markExhausted(model);
      if (ctx.fleet.allExhausted) ctx.groqDailyLimitHit = true;
    }
    const waitMs = (limits.retryAfterSeconds ?? 2) * 1000;
    await new Promise((r) => setTimeout(r, Math.min(waitMs, 15_000)));
    throw new Error(errMsg);
  }

  throw new Error(errMsg);
}

function estimateBatchTokens(request: BatchSummaryRequest): number {
  let t = GROQ_PROMPT_OVERHEAD_TOKENS + GROQ_MAX_OUTPUT_TOKENS;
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

export async function summarizeBatchWithGroq(
  request: BatchSummaryRequest,
  ctx: GroqSummarizerContext,
  options?: { batchIndex?: number },
): Promise<BatchSummaryResult[]> {
  if (!request.files?.length) return [];

  const batchIndex = options?.batchIndex ?? 0;
  const model = ctx.fleet.modelForBatch(batchIndex);
  if (!model) {
    ctx.groqDailyLimitHit = true;
    throw new Error("All Groq models exhausted for this run");
  }

  const prompt = buildBatchAnalysisPrompt(request);
  const tokenEstimate = estimateBatchTokens(request);
  await ctx.fleet.acquire(model, tokenEstimate);

  const raw = await groqChatJson(ctx, prompt, model);
  const parsed = parseGeminiBatchResponse(raw);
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

  if (missing.length < request.files.length) {
    const okResults = toResults(request, merged).filter((r) => r.analysis);
    if (missing.length <= 2) {
      const retry = await summarizeBatchWithGroq(
        { files: missing },
        ctx,
        options,
      );
      const byPath = new Map(retry.map((r) => [r.path, r]));
      return request.files.map((f) => {
        const hit = byPath.get(f.path) ?? okResults.find((r) => r.path === f.path);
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
  }

  return toResults(request, merged);
}

export async function mergeChunkSummariesWithGroq(
  path: string,
  chunkSummaries: string[],
  ctx: GroqSummarizerContext,
): Promise<string> {
  const model = ctx.fleet.modelForBatch(0);
  if (!model) throw new Error("No Groq model available");
  const prompt = buildMergeChunkPrompt(path, chunkSummaries);
  await ctx.fleet.acquire(model, 800);
  const raw = (await groqChatJson(ctx, prompt, model, 512)) as { summary?: string };
  return raw.summary ?? chunkSummaries.join(" ");
}