import type { SummaryProviderKind } from "@shared/pipeline";

import type { SummarizerConfig } from "./types";
import {
  mergeChunkSummariesWithGroq,
  summarizeBatchWithGroq,
  type GroqSummarizerContext,
} from "./groq";
import {
  mergeChunkSummaries as mergeChunkSummariesWithGemini,
  summarizeBatchWithGemini,
} from "./gemini";
import type { BatchSummaryRequest, BatchSummaryResult } from "./types";

export type ActiveSummaryCall = {
  provider: SummaryProviderKind;
  model: string;
};

export class SummarizerProviderError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "SummarizerProviderError";
  }
}

export type SummarizerRunContext = {
  groq: GroqSummarizerContext | null;
  gemini: SummarizerConfig | null;
  lastCall: ActiveSummaryCall | null;
  aiLimitNotice: boolean;
  usage?: import("./usage-tracker").UsageTracker;
};

export function createSummarizerRunContext(
  groq: GroqSummarizerContext | null,
  gemini: SummarizerConfig | null,
): SummarizerRunContext {
  return { groq, gemini, lastCall: null, aiLimitNotice: false };
}

export function isLiveSummarizerAvailable(ctx: SummarizerRunContext): boolean {
  return Boolean(ctx.groq || ctx.gemini);
}

export async function summarizeBatchWithProvider(
  request: BatchSummaryRequest,
  ctx: SummarizerRunContext,
  options?: { batchIndex?: number },
): Promise<BatchSummaryResult[]> {
  if (ctx.groq && !ctx.groq.fleet.allExhausted) {
    try {
      const results = await summarizeBatchWithGroq(request, ctx.groq, options);
      const model =
        ctx.groq.fleet.modelForBatch(options?.batchIndex ?? 0) ?? "groq";
      ctx.lastCall = { provider: "groq", model };
      return results;
    } catch (e) {
      if (ctx.groq.groqDailyLimitHit || ctx.groq.fleet.allExhausted) {
        ctx.aiLimitNotice = true;
      }
      if (ctx.gemini) {
        ctx.usage?.recordGeminiFallback();
        const results = await summarizeBatchWithGemini(request, ctx.gemini);
        ctx.usage?.recordLlmCall(
          "gemini",
          ctx.gemini.model ?? "gemini-4-hydrogen",
        );
        ctx.lastCall = {
          provider: "gemini",
          model: ctx.gemini.model ?? "gemini-4-hydrogen",
        };
        return results;
      }
      throw e;
    }
  }

  if (ctx.gemini) {
    const results = await summarizeBatchWithGemini(request, ctx.gemini);
    ctx.lastCall = {
      provider: "gemini",
      model: ctx.gemini.model ?? "gemini-4-hydrogen",
    };
    return results;
  }

  throw new SummarizerProviderError("No summarizer API configured");
}

export async function mergeChunkSummariesWithProvider(
  path: string,
  chunkSummaries: string[],
  ctx: SummarizerRunContext,
): Promise<string> {
  if (chunkSummaries.length === 0) return "";

  if (ctx.groq && !ctx.groq.fleet.allExhausted) {
    try {
      const merged = await mergeChunkSummariesWithGroq(path, chunkSummaries, ctx.groq);
      const model = ctx.groq.fleet.modelForBatch(0) ?? "groq";
      ctx.lastCall = { provider: "groq", model };
      return merged;
    } catch {
      if (ctx.groq.groqDailyLimitHit) ctx.aiLimitNotice = true;
      if (ctx.gemini) {
        ctx.usage?.recordGeminiFallback();
        return mergeChunkSummariesWithGemini(path, chunkSummaries, ctx.gemini);
      }
      return chunkSummaries.join(" ");
    }
  }

  if (ctx.gemini) {
    return mergeChunkSummariesWithGemini(path, chunkSummaries, ctx.gemini);
  }

  return chunkSummaries.join(" ");
}