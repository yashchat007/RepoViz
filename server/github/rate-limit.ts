import type { GitHubRateLimit } from "./types";

export function parseGitHubRateLimit(headers: Headers): GitHubRateLimit | undefined {
  const limit = headers.get("x-ratelimit-limit");
  const remaining = headers.get("x-ratelimit-remaining");
  const used = headers.get("x-ratelimit-used");
  const reset = headers.get("x-ratelimit-reset");

  if (!limit || !remaining || !reset) {
    return undefined;
  }

  return {
    limit: Number(limit),
    remaining: Number(remaining),
    used: used ? Number(used) : Number(limit) - Number(remaining),
    reset: Number(reset),
  };
}