import type { GeminiFileAnalysis } from "@server/summarizer/schemas";

import { getAppConfig, missingKeyMessage } from "@server/config";

import { tryGetRedisClient } from "./redis";

const ANALYSIS_PREFIX = "repoviz:analysis:";
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 30;

export interface CachedFileAnalysis {
  path: string;
  contentSha: string;
  summary: string;
  bullets: string[];
  category?: string;
  connections: GeminiFileAnalysis["connections"];
  classes: GeminiFileAnalysis["classes"];
  updatedAt: string;
}

export function analysisCacheKey(contentSha: string): string {
  return `${ANALYSIS_PREFIX}${contentSha}`;
}

export async function getCachedAnalysis(
  contentSha: string,
): Promise<CachedFileAnalysis | null> {
  if (!getAppConfig().upstash.configured) return null;

  const redis = tryGetRedisClient();
  if (!redis) return null;

  const raw = await redis.get<string>(analysisCacheKey(contentSha));
  if (!raw) return null;
  return typeof raw === "string"
    ? (JSON.parse(raw) as CachedFileAnalysis)
    : (raw as CachedFileAnalysis);
}

export async function setCachedAnalysis(
  entry: CachedFileAnalysis,
  ttlSeconds = DEFAULT_TTL_SECONDS,
): Promise<{ ok: boolean; message?: string }> {
  if (!getAppConfig().upstash.configured) {
    return { ok: false, message: missingKeyMessage("UPSTASH_REDIS") };
  }

  const redis = tryGetRedisClient();
  if (!redis) {
    return { ok: false, message: missingKeyMessage("UPSTASH_REDIS") };
  }

  await redis.set(analysisCacheKey(entry.contentSha), JSON.stringify(entry), {
    ex: ttlSeconds,
  });
  return { ok: true };
}