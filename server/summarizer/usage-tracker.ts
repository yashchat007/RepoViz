export type UsageLog = {
  provider: string;
  model: string;
  llmCalls: number;
  promptTokens: number;
  completionTokens: number;
  filesTotal: number;
  cacheHits: number;
  durationMs: number;
  groq429Count: number;
  geminiFallbackBatches: number;
  repoOverviewFromCache: boolean;
};

export class UsageTracker {
  llmCalls = 0;
  promptTokens = 0;
  completionTokens = 0;
  lastProvider = "none";
  lastModel = "none";
  groq429Count = 0;
  geminiFallbackBatches = 0;
  repoOverviewFromCache = false;

  recordLlmCall(
    provider: string,
    model: string,
    usage?: { prompt_tokens?: number; completion_tokens?: number },
  ) {
    this.llmCalls += 1;
    this.lastProvider = provider;
    this.lastModel = model;
    this.promptTokens += usage?.prompt_tokens ?? 0;
    this.completionTokens += usage?.completion_tokens ?? 0;
  }

  recordGroq429(_detail?: { model: string; waitMs: number }): void {
    this.groq429Count += 1;
  }

  recordGeminiFallback(): void {
    this.geminiFallbackBatches += 1;
  }

  logLine(
    payload: Omit<
      UsageLog,
      | "llmCalls"
      | "promptTokens"
      | "completionTokens"
      | "groq429Count"
      | "geminiFallbackBatches"
      | "repoOverviewFromCache"
    > & {
      provider?: string;
      model?: string;
      repoOverviewFromCache?: boolean;
    },
  ) {
    const line: UsageLog = {
      provider: payload.provider ?? this.lastProvider,
      model: payload.model ?? this.lastModel,
      llmCalls: this.llmCalls,
      promptTokens: this.promptTokens,
      completionTokens: this.completionTokens,
      filesTotal: payload.filesTotal,
      cacheHits: payload.cacheHits,
      durationMs: payload.durationMs,
      groq429Count: this.groq429Count,
      geminiFallbackBatches: this.geminiFallbackBatches,
      repoOverviewFromCache:
        payload.repoOverviewFromCache ?? this.repoOverviewFromCache,
    };
    console.log(JSON.stringify({ repoviz_usage: line }));
  }
}