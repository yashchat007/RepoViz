import { clerkClient } from "@clerk/nextjs/server";

import { GitHubAuthError } from "./errors";

const GITHUB_OAUTH_PROVIDER = "oauth_github";

/**
 * Returns the signed-in user's GitHub OAuth access token from Clerk.
 * Requires GitHub to be enabled as a social connection in the Clerk dashboard.
 */
export async function getGitHubAccessTokenForUser(
  userId: string,
): Promise<string> {
  const client = await clerkClient();
  const response = await client.users.getUserOauthAccessToken(
    userId,
    GITHUB_OAUTH_PROVIDER,
  );

  const token = response.data[0]?.token;
  if (!token) {
    throw new GitHubAuthError(
      "No GitHub OAuth token on this account. Sign in with GitHub via Clerk.",
    );
  }

  return token;
}