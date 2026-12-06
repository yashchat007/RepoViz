/** Per LLM HTTP call (Groq + Gemini). */
export const LLM_REQUEST_TIMEOUT_MS = 45_000;

/** Stop scheduling new summary batches before Vercel's 300s route limit. */
export const ANALYZE_TIME_BUDGET_MS = 270_000;

/** Target max tokens per chat completion (prompt + completion). */
export const GROQ_MAX_REQUEST_TOKENS = 6_000;

/** Reserved for system + schema instructions in each Groq request. */
export const GROQ_PROMPT_OVERHEAD_TOKENS = 1_200;

/** Legacy default; batches use maxOutputTokensForBatchFileCount(). */
export const GROQ_MAX_OUTPUT_TOKENS = 1_500;

/** File payload budget inside a single Groq request. */
export const GROQ_MAX_FILE_PAYLOAD_TOKENS =
  GROQ_MAX_REQUEST_TOKENS - GROQ_PROMPT_OVERHEAD_TOKENS - GROQ_MAX_OUTPUT_TOKENS;

export const DEFAULT_GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
] as const;