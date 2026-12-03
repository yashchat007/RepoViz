import { getAppConfig } from "@server/config";

import { buildFilePrompt } from "./gemini-prompts";
import { parseGeminiBatchResponse, type GeminiBatchResponse } from "./schemas";
import type {
  BatchSummaryRequest,
  BatchSummaryResult,
  SummarizerConfig,
} from "./types";

const GEMINI_MAX_OVERLOAD_RETRIES = 3;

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

async function geminiGenerateJson(
  prompt: string,
  config: SummarizerConfig,
): Promise<unknown> {
  if (!config.model?.trim()) {
    throw new SummarizerConfigError("GEMINI_MODEL is not configured");
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= GEMINI_MAX_OVERLOAD_RETRIES; attempt++) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.25,
        },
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
      return JSON.parse(text) as unknown;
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

export async function summarizeBatchWithGemini(
  request: BatchSummaryRequest,
  config?: SummarizerConfig,
): Promise<BatchSummaryResult[]> {
  const active = config ?? getSummarizerConfig();
  if (!active) {
    throw new SummarizerConfigError("GEMINI_API_KEY is not configured");
  }

  const prompt = buildBatchAnalysisPrompt(request);
  const raw = await geminiGenerateJson(prompt, active);
  const parsed = parseGeminiBatchResponse(raw);

  return parsed.files.map((f) => ({
    path: f.path,
    contentSha: request.files.find((x) => x.path === f.path)?.contentSha ?? "",
    summary: f.summary,
    analysis: f,
  }));
}

function buildBatchAnalysisPrompt(request: BatchSummaryRequest): string {
  const fileBlocks = request.files
    .map(
      (f) =>
        `### ${f.path}\n\`\`\`\n${f.content.slice(0, 8000)}\n\`\`\``,
    )
    .join("\n\n");

  return `You are helping beginners understand a GitHub repository. Analyze each file below.

Return JSON only, matching this schema:
{
  "files": [
    {
      "path": "string (exact path from input)",
      "summary": "2-4 beginner-friendly sentences",
      "bullets": ["what it does 1", "what it does 2"],
      "category": "short tag like UI, API, AUTH, STATE, DB",
      "connections": [{ "targetPath": "other/file.ts", "verb": "imports|renders|fetches|authorizes|calls" }],
      "classes": [{ "name": "ClassName", "description": "one line", "calls": ["OtherClass"] }]
    }
  ]
}

Rules:
- Use only target paths that appear in this batch or plausible repo-relative paths.
- Verb labels must be one of: imports, renders, fetches, authorizes, calls.
- Keep class names aligned with code when possible.

Files:
${fileBlocks}`;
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

  const prompt = `Merge these partial summaries of ${path} into one beginner-friendly paragraph (2-4 sentences). Return JSON: {"summary":"..."}

Chunks:
${chunkSummaries.map((c, i) => `${i + 1}. ${c}`).join("\n")}`;

  const raw = (await geminiGenerateJson(prompt, active)) as { summary?: string };
  return raw.summary ?? chunkSummaries.join(" ");
}

export { buildFilePrompt };

export type { GeminiBatchResponse };