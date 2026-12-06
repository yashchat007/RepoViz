import { auth } from "@clerk/nextjs/server";
import { isClerkAPIResponseError } from "@clerk/backend/errors";

import { missingKeyMessage } from "@server/config";
import { clerkApiErrorMessage } from "@server/lib/analyze-stream-error";

import { createGitHubClient } from "./client";
import { getGitHubAccessTokenForUser } from "./auth";
import { GitHubAuthError } from "./errors";

export type GitHubAccessMode = "oauth" | "anonymous";

export interface ResolvedGitHubClient {
  client: ReturnType<typeof createGitHubClient>;
  mode: GitHubAccessMode;
  warnings: string[];
}

export async function resolveGitHubClientForRequest(): Promise<ResolvedGitHubClient> {
  const warnings: string[] = [];
  const { userId } = await auth();

  if (userId) {
    try {
      const token = await getGitHubAccessTokenForUser(userId);
      return {
        client: createGitHubClient(token),
        mode: "oauth",
        warnings,
      };
    } catch (e) {
      if (e instanceof GitHubAuthError) {
        warnings.push(missingKeyMessage("GITHUB_OAUTH"));
      } else if (isClerkAPIResponseError(e)) {
        console.error("[repoviz] Clerk getUserOauthAccessToken (oauth_github) failed", {
          status: e.status,
          clerkTraceId: e.clerkTraceId,
          errors: e.errors,
        });
        warnings.push(
          `GitHub OAuth token unavailable (${clerkApiErrorMessage(e)}). Using unauthenticated GitHub API (60 requests/hour).`,
        );
      } else {
        throw e;
      }
    }
  }

  warnings.push(
    "Using unauthenticated GitHub API (60 requests/hour). Sign in with GitHub for 5,000/hour.",
  );
  return {
    client: createGitHubClient(undefined),
    mode: "anonymous",
    warnings,
  };
}