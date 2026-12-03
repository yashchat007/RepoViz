import { isClerkAPIResponseError } from "@clerk/backend/errors";

import { GitHubApiError, GitHubRateLimitError } from "@server/github";
import { ensureNonEmptyMessage } from "@/lib/analyze-client-errors";
import type { AnalyzeApiError } from "@shared/pipeline";

export { ensureNonEmptyMessage };

export function clerkApiErrorMessage(error: unknown): string {
  if (!isClerkAPIResponseError(error)) {
    return "";
  }

  const first = error.errors[0];
  const fromErrors =
    first?.longMessage?.trim() ||
    first?.message?.trim() ||
    undefined;

  const fromRoot =
    error.longMessage?.trim() || error.message?.trim() || undefined;

  return (
    fromErrors ||
    fromRoot ||
    `Clerk API error (HTTP ${error.status ?? "unknown"}) while fetching GitHub OAuth token.`
  );
}

export function formatAnalyzeStreamError(error: unknown): AnalyzeApiError {
  if (error instanceof GitHubRateLimitError) {
    return {
      type: "error",
      code: error.code,
      message: ensureNonEmptyMessage(
        error.message,
        "GitHub API rate limit exceeded.",
      ),
      details: error.rateLimit,
    };
  }

  if (error instanceof GitHubApiError) {
    return {
      type: "error",
      code: error.code,
      message: ensureNonEmptyMessage(
        error.message,
        `GitHub API error (${error.status}).`,
      ),
      details: error.rateLimit,
    };
  }

  if (isClerkAPIResponseError(error)) {
    return {
      type: "error",
      code: "CLERK_API",
      message: clerkApiErrorMessage(error),
      details: {
        status: error.status,
        clerkTraceId: error.clerkTraceId,
        errors: error.errors,
      },
    };
  }

  if (error instanceof Error) {
    return {
      type: "error",
      code: "ANALYZE_FAILED",
      message: ensureNonEmptyMessage(
        error.message,
        "Analysis failed on the server.",
      ),
    };
  }

  return {
    type: "error",
    code: "ANALYZE_FAILED",
    message: "Analysis failed on the server.",
  };
}