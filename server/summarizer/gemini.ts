import { getAppConfig } from "@server/config";

import { fetchWithLlmTimeout } from "./fetch-llm";
import { buildBatchAnalysisPrompt, buildMergeChunkPrompt } from "./prompts";
import { buildFilePrompt } from "./gemini-prompts";
import {
  GEMINI_BATCH_RESPONSE_SCHEMA,
  GEMINI_MERGE_SUMMARY_SCHEMA,
} from "./gemini-response-schema";
import {
  mergeBatchAnalysesWithRequest,
  parseGeminiBatchResponse,
  type GeminiBatchResponse,
} from "./schemas";
import type {
  BatchSummaryRequest,
  BatchSummaryResult,
  SummarizerConfig,
} from "./types";

const GEMINI_MAX_OVERLOAD_RETRIES = 3;
const GEMINI_JSON_PARSE_RETRIES = 1;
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

function isJsonParseError(error: unknown): boolean {
  if (error instanceof SyntaxError) return true;
  if (error instanceof Error) {
    const m = error.message.toLowerCase();
    return m.includes("json") || m.includes("unterminated") || m.includes("unexpected token");
  }
  return false;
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
): Promise<unknown> {
  const generationConfig: GeminiGenerationConfig = {
    responseMimeType: "application/json",
    temperature: 0.25,
    maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
    responseSchema,
  };

  let lastError: Error | undefined;

  for (let parseAttempt = 0; parseAttempt <= GEMINI_JSON_PARSE_RETRIES; parseAttempt++) {
    try {
      const text = await geminiGenerateText(prompt, config, generationConfig);
      return JSON.parse(text) as unknown;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (isJsonParseError(e) && parseAttempt < GEMINI_JSON_PARSE_RETRIES) {
        console.warn("[repoviz] Gemini JSON parse failed; retrying batch", {
          attempt: parseAttempt + 1,
          message: lastError.message,
        });
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new Error("Gemini JSON parse failed");
}

export async function summarizeBatchWithGemini(
  request: BatchSummaryRequest,
  config?: SummarizerConfig,
): Promise<BatchSummaryResult[]> {
  const active = config ?? getSummarizerConfig();
  if (!active) {
    throw new SummarizerConfigError("GEMINI_API_KEY is not configured");
  }

  const prompt = buildBatchAnalysisPrompt(request);
  const raw = await geminiGenerateJson(
    prompt,
    active,
    GEMINI_BATCH_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
  );
  const parsed = parseGeminiBatchResponse(raw);
  const merged = mergeBatchAnalysesWithRequest(
    request.files.map((f) => f.path),
    parsed.files,
  );

  return merged.map((f) => ({
    path: f.path,
    contentSha: request.files.find((x) => x.path === f.path)?.contentSha ?? "",
    summary: f.summary,
    analysis: f.summary.trim() ? f : undefined,
  }));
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