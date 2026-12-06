export type UsageLog = {
  provider: string;
  model: string;
  llmCalls: number;
  promptTokens: number;
  completionTokens: number;
  filesTotal: number;
  cacheHits: number;
  durationMs: number;
};

export class UsageTracker {
  llmCalls = 0;
  promptTokens = 0;
  completionTokens = 0;
  lastProvider = "none";
  lastModel = "none";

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

  logLine(payload: Omit<UsageLog, keyof UsageTracker | "provider" | "model"> & {
    provider?: string;
    model?: string;
  }) {
    const line: UsageLog = {
      provider: payload.provider ?? this.lastProvider,
      model: payload.model ?? this.lastModel,
      llmCalls: this.llmCalls,
      promptTokens: this.promptTokens,
      completionTokens: this.completionTokens,
      filesTotal: payload.filesTotal,
      cacheHits: payload.cacheHits,
      durationMs: payload.durationMs,
    };
    console.log(JSON.stringify({ repoviz_usage: line }));
  }
}