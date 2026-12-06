import { getGroqConfig } from "@server/config";

import {
  GROQ_MAX_OUTPUT_TOKENS,
  GROQ_PROMPT_OVERHEAD_TOKENS,
} from "./constants";
import { fetchWithLlmTimeout } from "./fetch-llm";
import {
  GroqModelPool,
  isGroqDailyLimitExhausted,
  paceGroqAfterResponse,
  parseGroqRateLimitHeaders,
} from "./groq-model-pool";
import { buildBatchAnalysisPrompt, buildMergeChunkPrompt } from "./prompts";
import { parseGeminiBatchResponse } from "./schemas";
import type { BatchSummaryRequest, BatchSummaryResult } from "./types";

const GROQ_JSON_PARSE_RETRIES = 1;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export type GroqSummarizerContext = {
  pool: GroqModelPool;
  apiKey: string;
  /** Set when every Groq model hit daily limits. */
  groqDailyLimitHit?: boolean;
  onUsage?: GroqUsageHook;
};

export function createGroqSummarizerContext(): GroqSummarizerContext | null {
  const groq = getGroqConfig();
  if (!groq?.apiKey) return null;
  return {
    apiKey: groq.apiKey,
    pool: new GroqModelPool(groq.models),
  };
}

function isJsonParseError(error: unknown): boolean {
  if (error instanceof SyntaxError) return true;
  if (error instanceof Error) {
    const m = error.message.toLowerCase();
    return m.includes("json") || m.includes("unterminated") || m.includes("unexpected token");
  }
  return false;
}

type OpenAiChatResponse = {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
  usage?: { prompt_tokens?: number; completion_tokens?: number };
};

export type GroqUsageHook = (
  model: string,
  usage?: { prompt_tokens?: number; completion_tokens?: number },
) => void;

async function groqChatJson(
  ctx: GroqSummarizerContext,
  prompt: string,
  maxOutputTokens = GROQ_MAX_OUTPUT_TOKENS,
): Promise<unknown> {
  let lastError: Error | undefined;

  for (let parseAttempt = 0; parseAttempt <= GROQ_JSON_PARSE_RETRIES; parseAttempt++) {
    try {
      const text = await groqChatText(ctx, prompt, maxOutputTokens);
      return JSON.parse(text) as unknown;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (isJsonParseError(e) && parseAttempt < GROQ_JSON_PARSE_RETRIES) {
        console.warn("[repoviz] Groq JSON parse failed; retrying", {
          attempt: parseAttempt + 1,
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
  maxOutputTokens: number,
): Promise<string> {
  const maxModelAttempts = ctx.pool.models.length || 1;

  for (let modelAttempt = 0; modelAttempt < maxModelAttempts; modelAttempt++) {
    const model = ctx.pool.currentModel;
    if (!model) {
      ctx.groqDailyLimitHit = true;
      throw new Error("All Groq models exhausted for this run");
    }

    const response = await fetchWithLlmTimeout(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ctx.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.25,
        max_tokens: maxOutputTokens,
        response_format: { type: "json_object" },
      }),
    });

    const limits = parseGroqRateLimitHeaders(response.headers);
    const body = (await response.json()) as OpenAiChatResponse;
    const errMsg = body.error?.message ?? `Groq API error (${response.status})`;

    if (response.ok) {
      await paceGroqAfterResponse(limits);
      ctx.onUsage?.(model, body.usage);
      const text = body.choices?.[0]?.message?.content;
      if (!text) throw new Error("Groq returned empty response");
      return text;
    }

    if (response.status === 429) {
      const daily = isGroqDailyLimitExhausted(response.status, errMsg, limits);
      if (daily) {
        ctx.pool.markCurrentExhaustedForDay();
        if (ctx.pool.allExhausted) {
          ctx.groqDailyLimitHit = true;
          throw new Error("Groq free tier daily limit reached");
        }
        continue;
      }
      ctx.pool.rotateOnRateLimit();
      const waitMs = (limits.retryAfterSeconds ?? 2) * 1000;
      await new Promise((r) => setTimeout(r, Math.min(waitMs, 15_000)));
      continue;
    }

    throw new Error(errMsg);
  }

  ctx.groqDailyLimitHit = true;
  throw new Error("Groq requests failed after model rotation");
}

export async function summarizeBatchWithGroq(
  request: BatchSummaryRequest,
  ctx: GroqSummarizerContext,
): Promise<BatchSummaryResult[]> {
  const prompt = buildBatchAnalysisPrompt(request);
  const _promptTokens = GROQ_PROMPT_OVERHEAD_TOKENS;
  void _promptTokens;

  const raw = await groqChatJson(ctx, prompt);
  const parsed = parseGeminiBatchResponse(raw);

  return parsed.files.map((f) => ({
    path: f.path,
    contentSha: request.files.find((x) => x.path === f.path)?.contentSha ?? "",
    summary: f.summary,
    analysis: f,
  }));
}

export async function mergeChunkSummariesWithGroq(
  path: string,
  chunkSummaries: string[],
  ctx: GroqSummarizerContext,
): Promise<string> {
  const prompt = buildMergeChunkPrompt(path, chunkSummaries);
  const raw = (await groqChatJson(ctx, prompt, 512)) as { summary?: string };
  return raw.summary ?? chunkSummaries.join(" ");
}