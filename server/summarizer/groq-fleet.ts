import type { GroqRateLimitSnapshot } from "./groq-model-pool";

const TPM_LIMIT = 8_000;
const RPM_LIMIT = 30;

type BucketState = {
  remainingTokens: number;
  remainingRequests: number;
  resetTokensAt: number;
  resetRequestsAt: number;
  exhaustedDaily: boolean;
};

export class GroqFleet {
  readonly models: string[];
  private readonly buckets = new Map<string, BucketState>();
  private readonly exhausted = new Set<string>();

  constructor(models: string[]) {
    this.models = models.length > 0 ? [...models] : [];
    const now = Date.now();
    for (const m of this.models) {
      this.buckets.set(m, {
        remainingTokens: TPM_LIMIT,
        remainingRequests: RPM_LIMIT,
        resetTokensAt: now + 60_000,
        resetRequestsAt: now + 60_000,
        exhaustedDaily: false,
      });
    }
  }

  get allExhausted(): boolean {
    return this.models.length === 0 || this.exhausted.size >= this.models.length;
  }

  liveModels(): string[] {
    return this.models.filter((m) => !this.exhausted.has(m));
  }

  modelForBatch(batchIndex: number): string | null {
    if (this.allExhausted) return null;
    const live = this.liveModels();
    if (live.length === 0) return null;
    return live[batchIndex % live.length]!;
  }

  alternateModel(current: string): string | null {
    const live = this.liveModels().filter((m) => m !== current);
    return live[0] ?? null;
  }

  markExhausted(model: string): void {
    this.exhausted.add(model);
    const b = this.buckets.get(model);
    if (b) b.exhaustedDaily = true;
  }

  /** After HTTP 429, hold this model until the rate-limit window resets. */
  markRateLimited(model: string, limits: GroqRateLimitSnapshot): void {
    const b = this.buckets.get(model);
    if (!b) return;
    b.remainingRequests = 0;
    if (limits.resetTokensSeconds) {
      b.resetTokensAt = Date.now() + limits.resetTokensSeconds * 1000;
      b.remainingTokens = 0;
    }
    if (limits.retryAfterSeconds) {
      const until = Date.now() + limits.retryAfterSeconds * 1000;
      b.resetRequestsAt = Math.max(b.resetRequestsAt, until);
    }
  }

  applyHeaders(model: string, limits: GroqRateLimitSnapshot): void {
    const b = this.buckets.get(model);
    if (!b) return;
    if (limits.remainingTokens !== undefined) {
      b.remainingTokens = limits.remainingTokens;
    }
    if (limits.resetTokensSeconds) {
      b.resetTokensAt = Date.now() + limits.resetTokensSeconds * 1000;
    }
  }

  private refreshWindow(state: BucketState): void {
    const now = Date.now();
    if (now >= state.resetTokensAt) {
      state.remainingTokens = TPM_LIMIT;
      state.resetTokensAt = now + 60_000;
    }
    if (now >= state.resetRequestsAt) {
      state.remainingRequests = RPM_LIMIT;
      state.resetRequestsAt = now + 60_000;
    }
  }

  private canSatisfyNow(model: string, estimatedTokens: number): boolean {
    const state = this.buckets.get(model);
    if (!state || state.exhaustedDaily || this.exhausted.has(model)) return false;
    this.refreshWindow(state);
    return (
      state.remainingTokens >= estimatedTokens && state.remainingRequests > 0
    );
  }

  private reserve(model: string, estimatedTokens: number): void {
    const state = this.buckets.get(model)!;
    state.remainingTokens = Math.max(0, state.remainingTokens - estimatedTokens);
    state.remainingRequests = Math.max(0, state.remainingRequests - 1);
  }

  /**
   * Pick a model with budget now, preferring the batch rotation slot.
   * Waits only when every live model is short on TPM/RPM.
   */
  async acquireAny(
    estimatedTokens: number,
    preferBatchIndex: number,
  ): Promise<string> {
    const preferred = this.modelForBatch(preferBatchIndex);

    for (let attempt = 0; attempt < 16; attempt++) {
      const live = this.liveModels();
      if (live.length === 0) {
        throw new Error("All Groq models exhausted for this run");
      }

      const ordered = [...live].sort((a, b) => {
        const score = (m: string) => {
          let s = this.canSatisfyNow(m, estimatedTokens) ? 10_000 : 0;
          if (m === preferred) s += 500;
          const st = this.buckets.get(m);
          if (st) s += st.remainingTokens;
          return s;
        };
        return score(b) - score(a);
      });

      for (const model of ordered) {
        if (this.canSatisfyNow(model, estimatedTokens)) {
          this.reserve(model, estimatedTokens);
          return model;
        }
      }

      let minWait = 4_000;
      for (const model of live) {
        const state = this.buckets.get(model);
        if (!state) continue;
        this.refreshWindow(state);
        const wait = Math.max(
          50,
          state.resetTokensAt - Date.now(),
          state.resetRequestsAt - Date.now(),
        );
        minWait = Math.min(minWait, wait);
      }
      await new Promise((r) => setTimeout(r, Math.min(minWait, 1_500)));
    }

    const fallback = preferred ?? liveModelsFallback(this);
    if (fallback && this.canSatisfyNow(fallback, Math.min(estimatedTokens, 2_000))) {
      this.reserve(fallback, estimatedTokens);
      return fallback;
    }

    throw new Error("Groq fleet could not acquire model budget");
  }

  /** @deprecated use acquireAny */
  async acquire(model: string, estimatedTokens: number): Promise<void> {
    if (this.canSatisfyNow(model, estimatedTokens)) {
      this.reserve(model, estimatedTokens);
      return;
    }
    await this.acquireAny(estimatedTokens, this.models.indexOf(model));
  }
}

function liveModelsFallback(fleet: GroqFleet): string | null {
  const live = fleet.liveModels();
  return live[0] ?? null;
}