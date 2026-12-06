import { DEFAULT_GROQ_MODELS } from "@server/summarizer/constants";

export type ConfigKey =
  | "CLERK"
  | "GITHUB_OAUTH"
  | "UPSTASH_REDIS"
  | "GROQ"
  | "GEMINI";

export interface AppConfig {
  clerk: {
    publishableKey?: string;
    secretKey?: string;
    configured: boolean;
  };
  upstash: {
    url?: string;
    token?: string;
    configured: boolean;
  };
  groq: {
    apiKey?: string;
    models: string[];
    configured: boolean;
  };
  gemini: {
    apiKey?: string;
    model: string;
    configured: boolean;
  };
  limits: {
    maxSourceFiles: number;
    summarizerBatchSize: number;
  };
}

export function getAppConfig(): AppConfig {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const groqModelsRaw = process.env.GROQ_MODELS?.trim();
  const groqModels = groqModelsRaw
    ? groqModelsRaw.split(",").map((m) => m.trim()).filter(Boolean)
    : [...DEFAULT_GROQ_MODELS];

  return {
    clerk: {
      publishableKey,
      secretKey,
      configured: Boolean(publishableKey && secretKey),
    },
    upstash: {
      url: upstashUrl,
      token: upstashToken,
      configured: Boolean(upstashUrl && upstashToken),
    },
    groq: {
      apiKey: groqKey,
      models: groqModels,
      configured: Boolean(groqKey),
    },
    gemini: {
      apiKey: geminiKey,
      model: process.env.GEMINI_MODEL ?? "gemini-4-hydrogen",
      configured: Boolean(geminiKey),
    },
    limits: {
      maxSourceFiles: Number(process.env.REPOVIZ_MAX_FILES ?? "200"),
      summarizerBatchSize: Number(process.env.REPOVIZ_BATCH_SIZE ?? "10"),
    },
  };
}

export function getGroqConfig():
  | { apiKey: string; models: string[] }
  | null {
  const config = getAppConfig();
  if (!config.groq.configured || !config.groq.apiKey) {
    return null;
  }
  return { apiKey: config.groq.apiKey, models: config.groq.models };
}

export function missingKeyMessage(key: ConfigKey): string {
  switch (key) {
    case "CLERK":
      return "Add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to .env.local (see .env.example).";
    case "GITHUB_OAUTH":
      return "Sign in with GitHub via Clerk, and enable the GitHub OAuth connection in the Clerk dashboard.";
    case "UPSTASH_REDIS":
      return "Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to cache summaries (optional).";
    case "GROQ":
      return "Add GROQ_API_KEY (primary summarizer) or GEMINI_API_KEY (fallback) for live AI summaries.";
    case "GEMINI":
      return "Add GEMINI_API_KEY from Google AI Studio as fallback when Groq is unavailable.";
    default:
      return "Missing configuration.";
  }
}