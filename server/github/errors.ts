import type { GitHubRateLimit } from "./types";

export class GitHubAuthError extends Error {
  readonly code = "GITHUB_AUTH";

  constructor(message: string) {
    super(message);
    this.name = "GitHubAuthError";
  }
}

export class GitHubApiError extends Error {
  code: string = "GITHUB_API";

  constructor(
    message: string,
    readonly status: number,
    readonly rateLimit?: GitHubRateLimit,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "GitHubApiError";
  }
}

export class GitHubRateLimitError extends GitHubApiError {
  constructor(rateLimit: GitHubRateLimit) {
    super("GitHub API rate limit exceeded", 403, rateLimit);
    this.name = "GitHubRateLimitError";
    this.code = "GITHUB_RATE_LIMIT";
  }
}