import { getAppConfig } from "@server/config";

import { tryGetRedisClient } from "./redis";

const PREFIX = "repoviz:repo-overview:";
const TTL_SECONDS = 60 * 60 * 24 * 14;

export interface CachedRepoOverview {
  owner: string;
  repo: string;
  treeFingerprint: string;
  summary: string;
  bullets: string[];
  updatedAt: string;
}

export function repoOverviewCacheKey(
  owner: string,
  repo: string,
  treeFingerprint: string,
): string {
  return `${PREFIX}${owner}/${repo}@${treeFingerprint}`;
}

export async function getCachedRepoOverview(
  owner: string,
  repo: string,
  treeFingerprint: string,
): Promise<CachedRepoOverview | null> {
  if (!getAppConfig().upstash.configured) return null;
  const redis = tryGetRedisClient();
  if (!redis) return null;

  const raw = await redis.get<string>(
    repoOverviewCacheKey(owner, repo, treeFingerprint),
  );
  if (!raw) return null;
  return typeof raw === "string"
    ? (JSON.parse(raw) as CachedRepoOverview)
    : (raw as CachedRepoOverview);
}

export async function setCachedRepoOverview(entry: CachedRepoOverview): Promise<void> {
  if (!getAppConfig().upstash.configured) return;
  const redis = tryGetRedisClient();
  if (!redis) return;

  await redis.set(
    repoOverviewCacheKey(entry.owner, entry.repo, entry.treeFingerprint),
    JSON.stringify(entry),
    { ex: TTL_SECONDS },
  );
}