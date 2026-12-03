export type ConfigKey =
  | "CLERK"
  | "GITHUB_OAUTH"
  | "UPSTASH_REDIS"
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
    gemini: {
      apiKey: geminiKey,
      model: process.env.GEMINI_MODEL ?? "gemini-4-hydrogen",
      configured: Boolean(geminiKey),
    },
    limits: {
      maxSourceFiles: Number(process.env.REPOVIZ_MAX_FILES ?? "48"),
      summarizerBatchSize: Number(process.env.REPOVIZ_BATCH_SIZE ?? "10"),
    },
  };
}

export function missingKeyMessage(key: ConfigKey): string {
  switch (key) {
    case "CLERK":
      return "Add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to .env.local (see .env.example).";
    case "GITHUB_OAUTH":
      return "Sign in with GitHub via Clerk, and enable the GitHub OAuth connection in the Clerk dashboard.";
    case "UPSTASH_REDIS":
      return "Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to cache summaries (optional).";
    case "GEMINI":
      return "Add GEMINI_API_KEY from Google AI Studio to enable live AI summaries.";
    default:
      return "Missing configuration.";
  }
}