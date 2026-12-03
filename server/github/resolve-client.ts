import { auth } from "@clerk/nextjs/server";

import { missingKeyMessage } from "@server/config";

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