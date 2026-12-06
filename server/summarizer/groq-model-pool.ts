export type GroqRateLimitSnapshot = {
  remainingTokens?: number;
  resetTokensSeconds?: number;
  retryAfterSeconds?: number;
};

export function parseGroqRateLimitHeaders(headers: Headers): GroqRateLimitSnapshot {
  const remainingTokens = headers.get("x-ratelimit-remaining-tokens");
  const resetTokens = headers.get("x-ratelimit-reset-tokens");
  const retryAfter = headers.get("retry-after");

  return {
    remainingTokens: remainingTokens ? Number(remainingTokens) : undefined,
    resetTokensSeconds: resetTokens ? Number(resetTokens) : undefined,
    retryAfterSeconds: retryAfter ? Number(retryAfter) : undefined,
  };
}

export function isGroqDailyLimitExhausted(
  status: number,
  bodyMessage: string,
  limits: GroqRateLimitSnapshot,
): boolean {
  if (status !== 429) return false;
  const msg = bodyMessage.toLowerCase();
  if (msg.includes("tokens per day") || msg.includes("requests per day")) {
    return true;
  }
  if (limits.remainingTokens === 0 && (limits.resetTokensSeconds ?? 0) > 3_600) {
    return true;
  }
  return false;
}

/**
 * Rotates Groq models on 429 / daily exhaustion. Pure state machine for tests.
 */
export class GroqModelPool {
  readonly models: string[];
  private index = 0;
  private exhausted = new Set<string>();
  allExhausted = false;

  constructor(models: string[]) {
    this.models = models.length > 0 ? [...models] : [];
  }

  get currentModel(): string | null {
    if (this.allExhausted || this.models.length === 0) return null;
    return this.models[this.index] ?? null;
  }

  markCurrentExhaustedForDay(): string | null {
    const model = this.currentModel;
    if (!model) {
      this.allExhausted = true;
      return null;
    }
    this.exhausted.add(model);
    return this.rotateToNext();
  }

  rotateOnRateLimit(): string | null {
    return this.rotateToNext();
  }

  private rotateToNext(): string | null {
    const start = this.index;
    do {
      this.index = (this.index + 1) % this.models.length;
      const candidate = this.models[this.index]!;
      if (!this.exhausted.has(candidate)) {
        return candidate;
      }
    } while (this.index !== start);

    this.allExhausted = true;
    return null;
  }
}

export async function paceGroqAfterResponse(limits: GroqRateLimitSnapshot): Promise<void> {
  if (limits.retryAfterSeconds && limits.retryAfterSeconds > 0) {
    await sleepMs(limits.retryAfterSeconds * 1000);
    return;
  }
  if (
    limits.remainingTokens !== undefined &&
    limits.remainingTokens < 500 &&
    limits.resetTokensSeconds
  ) {
    await sleepMs(Math.min(limits.resetTokensSeconds * 1000, 15_000));
  }
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}