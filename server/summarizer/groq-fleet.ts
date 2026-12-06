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

  modelForBatch(batchIndex: number): string | null {
    if (this.allExhausted) return null;
    const live = this.models.filter((m) => !this.exhausted.has(m));
    if (live.length === 0) return null;
    return live[batchIndex % live.length]!;
  }

  markExhausted(model: string): void {
    this.exhausted.add(model);
    const b = this.buckets.get(model);
    if (b) b.exhaustedDaily = true;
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

  async acquire(model: string, estimatedTokens: number): Promise<void> {
    const state = this.buckets.get(model);
    if (!state) return;

    for (let attempt = 0; attempt < 12; attempt++) {
      this.refreshWindow(state);
      if (
        state.remainingTokens >= estimatedTokens &&
        state.remainingRequests > 0 &&
        !state.exhaustedDaily
      ) {
        state.remainingTokens -= estimatedTokens;
        state.remainingRequests -= 1;
        return;
      }
      const waitMs = Math.min(
        4_000,
        Math.max(200, state.resetTokensAt - Date.now(), state.resetRequestsAt - Date.now()),
      );
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
}