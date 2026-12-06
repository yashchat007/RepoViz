import { getAppConfig } from "@server/config";

import { fetchWithLlmTimeout } from "./fetch-llm";
import { buildBatchAnalysisPrompt, buildMergeChunkPrompt } from "./prompts";
import { buildFilePrompt } from "./gemini-prompts";
import {
  GEMINI_BATCH_RESPONSE_SCHEMA,
  GEMINI_MERGE_SUMMARY_SCHEMA,
} from "./gemini-response-schema";
import { maxOutputTokensForBatchFileCount, splitBatchInHalf } from "./output-budget";
import {
  mergeBatchAnalysesWithRequest,
  parseBatchResponseFromText,
  parseGeminiBatchResponse,
  type GeminiBatchResponse,
} from "./schemas";
import type {
  BatchSummaryRequest,
  BatchSummaryResult,
  SummarizerConfig,
} from "./types";

const GEMINI_MAX_OVERLOAD_RETRIES = 3;
const GEMINI_MAX_OUTPUT_TOKENS = 16_384;

export class SummarizerConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SummarizerConfigError";
  }
}

export function getSummarizerConfig(): SummarizerConfig | null {
  const config = getAppConfig();
  if (!config.gemini.configured || !config.gemini.apiKey) {
    return null;
  }
  return { apiKey: config.gemini.apiKey, model: config.gemini.model };
}

type GeminiErrorBody = {
  error?: {
    message?: string;
    status?: string;
    code?: number;
  };
};

type GeminiGenerationConfig = {
  responseMimeType: string;
  temperature: number;
  maxOutputTokens: number;
  responseSchema?: Record<string, unknown>;
};

export function isGeminiOverloadError(
  httpStatus: number,
  body: GeminiErrorBody,
): boolean {
  const msg = (body.error?.message ?? "").toLowerCase();
  const apiStatus = (body.error?.status ?? "").toUpperCase();

  if (httpStatus === 429 || httpStatus === 503) {
    return true;
  }
  if (apiStatus === "UNAVAILABLE" || apiStatus === "RESOURCE_EXHAUSTED") {
    return true;
  }
  if (msg.includes("high demand")) {
    return true;
  }
  return false;
}

function overloadBackoffMs(attempt: number): number {
  const baseMs = 2000 + attempt * 500;
  const jitterMs = Math.random() * 3000;
  return Math.min(baseMs + jitterMs, 5500);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function geminiGenerateText(
  prompt: string,
  config: SummarizerConfig,
  generationConfig: GeminiGenerationConfig,
): Promise<string> {
  if (!config.model?.trim()) {
    throw new SummarizerConfigError("GEMINI_MODEL is not configured");
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= GEMINI_MAX_OVERLOAD_RETRIES; attempt++) {
    const response = await fetchWithLlmTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
      }),
    });

    const body = (await response.json()) as GeminiErrorBody & {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };

    if (response.ok) {
      const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error("Gemini returned empty response");
      }
      return text;
    }

    const message = body.error?.message ?? `Gemini API error (${response.status})`;

    if (isGeminiOverloadError(response.status, body) && attempt < GEMINI_MAX_OVERLOAD_RETRIES) {
      await sleep(overloadBackoffMs(attempt));
      continue;
    }

    lastError = new Error(message);
    break;
  }

  throw lastError ?? new Error("Gemini request failed");
}

async function geminiGenerateJson(
  prompt: string,
  config: SummarizerConfig,
  responseSchema: Record<string, unknown>,
  maxOutputTokens = GEMINI_MAX_OUTPUT_TOKENS,
): Promise<unknown> {
  const generationConfig: GeminiGenerationConfig = {
    responseMimeType: "application/json",
    temperature: 0.25,
    maxOutputTokens,
    responseSchema,
  };

  const text = await geminiGenerateText(prompt, config, generationConfig);
  const parsed = parseBatchResponseFromText(text);
  if (parsed.files.length > 0) {
    return { files: parsed.files };
  }
  try {
    return JSON.parse(text) as unknown;
  } catch (e) {
    throw e instanceof Error ? e : new Error(String(e));
  }
}

async function geminiBatchOnce(
  request: BatchSummaryRequest,
  config: SummarizerConfig,
): Promise<BatchSummaryResult[]> {
  const prompt = buildBatchAnalysisPrompt(request);
  const maxOut = maxOutputTokensForBatchFileCount(request.files.length);
  const raw = await geminiGenerateJson(
    prompt,
    config,
    GEMINI_BATCH_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
    maxOut,
  );
  const merged = mergeBatchAnalysesWithRequest(
    request.files.map((f) => f.path),
    parseGeminiBatchResponse(raw).files,
  );

  const results = merged.map((f) => ({
    path: f.path,
    contentSha: request.files.find((x) => x.path === f.path)?.contentSha ?? "",
    summary: f.summary,
    analysis: f.summary.trim() ? f : undefined,
  }));

  const missing = request.files.filter((f) => {
    const row = results.find((r) => r.path === f.path);
    return !row?.analysis;
  });

  if (missing.length === 0) return results;

  if (missing.length < request.files.length && missing.length <= 4) {
    const retries = await Promise.all(
      missing.map((f) => geminiBatchOnce({ files: [f] }, config)),
    );
    const byPath = new Map(retries.flat().map((r) => [r.path, r]));
    return request.files.map(
      (f) =>
        byPath.get(f.path) ?? results.find((r) => r.path === f.path)!,
    );
  }

  if (missing.length === request.files.length && request.files.length > 1) {
    const [left, right] = splitBatchInHalf(request.files);
    const [a, b] = await Promise.all([
      geminiBatchOnce({ files: left }, config),
      right.length
        ? geminiBatchOnce({ files: right }, config)
        : Promise.resolve([]),
    ]);
    return [...a, ...b];
  }

  return results;
}

export async function summarizeBatchWithGemini(
  request: BatchSummaryRequest,
  config?: SummarizerConfig,
): Promise<BatchSummaryResult[]> {
  const active = config ?? getSummarizerConfig();
  if (!active) {
    throw new SummarizerConfigError("GEMINI_API_KEY is not configured");
  }
  if (!request.files.length) return [];

  try {
    return await geminiBatchOnce(request, active);
  } catch (e) {
    if (request.files.length > 1) {
      const [left, right] = splitBatchInHalf(request.files);
      const [a, b] = await Promise.all([
        geminiBatchOnce({ files: left }, active).catch(() => []),
        geminiBatchOnce({ files: right }, active).catch(() => []),
      ]);
      if (a.length + b.length > 0) return [...a, ...b];
    }
    throw e;
  }
}

export async function mergeChunkSummaries(
  path: string,
  chunkSummaries: string[],
  config?: SummarizerConfig,
): Promise<string> {
  const active = config ?? getSummarizerConfig();
  if (!active) {
    return chunkSummaries.join(" ");
  }

  const prompt = buildMergeChunkPrompt(path, chunkSummaries);

  const raw = (await geminiGenerateJson(
    prompt,
    active,
    GEMINI_MERGE_SUMMARY_SCHEMA as unknown as Record<string, unknown>,
  )) as { summary?: string };
  return raw.summary ?? chunkSummaries.join(" ");
}

export { buildFilePrompt };

export type { GeminiBatchResponse };