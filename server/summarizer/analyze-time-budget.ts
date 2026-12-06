import { ANALYZE_TIME_BUDGET_MS } from "./constants";

export class AnalyzeTimeBudget {
  private readonly startedAt: number;
  readonly budgetMs: number;

  constructor(startedAt = Date.now(), budgetMs = ANALYZE_TIME_BUDGET_MS) {
    this.startedAt = startedAt;
    this.budgetMs = budgetMs;
  }

  elapsedMs(now = Date.now()): number {
    return now - this.startedAt;
  }

  remainingMs(now = Date.now()): number {
    return Math.max(0, this.budgetMs - this.elapsedMs(now));
  }

  /** Leave headroom for graph build + one in-flight batch. */
  shouldScheduleMoreBatches(now = Date.now(), reserveMs = 25_000): boolean {
    return this.remainingMs(now) > reserveMs;
  }

  isNearExhausted(now = Date.now(), reserveMs = 25_000): boolean {
    return !this.shouldScheduleMoreBatches(now, reserveMs);
  }
}