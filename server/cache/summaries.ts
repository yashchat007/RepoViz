import type { FileSummary } from "@shared/types";

import { getRedisClient, tryGetRedisClient } from "./redis";

const SUMMARY_KEY_PREFIX = "repoviz:summary:";
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function summaryCacheKey(contentSha: string): string {
  return `${SUMMARY_KEY_PREFIX}${contentSha}`;
}

export async function getCachedFileSummary(
  contentSha: string,
): Promise<FileSummary | null> {
  const redis = tryGetRedisClient();
  if (!redis) {
    return null;
  }

  const raw = await redis.get<string>(summaryCacheKey(contentSha));
  if (!raw) {
    return null;
  }

  if (typeof raw === "string") {
    return JSON.parse(raw) as FileSummary;
  }

  return raw as unknown as FileSummary;
}

export async function setCachedFileSummary(
  summary: FileSummary,
  ttlSeconds = DEFAULT_TTL_SECONDS,
): Promise<void> {
  const redis = getRedisClient();
  const key = summaryCacheKey(summary.contentSha);
  await redis.set(key, JSON.stringify(summary), { ex: ttlSeconds });
}

export async function getManyCachedSummaries(
  contentShas: string[],
): Promise<Map<string, FileSummary>> {
  const redis = tryGetRedisClient();
  const result = new Map<string, FileSummary>();

  if (!redis || contentShas.length === 0) {
    return result;
  }

  const keys = contentShas.map(summaryCacheKey);
  const values = await redis.mget<(string | FileSummary | null)[]>(...keys);

  for (let i = 0; i < contentShas.length; i++) {
    const value = values[i];
    if (!value) continue;

    const parsed: FileSummary =
      typeof value === "string" ? (JSON.parse(value) as FileSummary) : (value as FileSummary);

    result.set(contentShas[i]!, parsed);
  }

  return result;
}