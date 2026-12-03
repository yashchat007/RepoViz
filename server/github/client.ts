import {
  GitHubApiError,
  GitHubRateLimitError,
} from "./errors";
import { parseGitHubRateLimit } from "./rate-limit";
import type {
  GitHubFileContent,
  GitHubRateLimit,
  GitHubRepoRef,
  GitHubTreeResponse,
} from "./types";

const GITHUB_API_BASE = "https://api.github.com";

export interface GitHubClientOptions {
  accessToken?: string;
}

export interface GitHubRequestResult<T> {
  data: T;
  rateLimit?: GitHubRateLimit;
}

export class GitHubClient {
  constructor(private readonly options: GitHubClientOptions) {}

  private async request<T>(
    path: string,
    init?: RequestInit,
  ): Promise<GitHubRequestResult<T>> {
    const url = path.startsWith("http") ? path : `${GITHUB_API_BASE}${path}`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers as Record<string, string> | undefined),
    };

    if (this.options.accessToken) {
      headers.Authorization = `Bearer ${this.options.accessToken}`;
    }

    const response = await fetch(url, { ...init, headers });

    const rateLimit = parseGitHubRateLimit(response.headers);
    const text = await response.text();
    const body = text ? (JSON.parse(text) as unknown) : undefined;

    if (response.status === 403 && rateLimit && rateLimit.remaining === 0) {
      throw new GitHubRateLimitError(rateLimit);
    }

    if (!response.ok) {
      const message =
        typeof body === "object" &&
        body !== null &&
        "message" in body &&
        typeof (body as { message: unknown }).message === "string"
          ? (body as { message: string }).message
          : `GitHub API error (${response.status})`;

      throw new GitHubApiError(message, response.status, rateLimit, body);
    }

    return { data: body as T, rateLimit };
  }

  async getRepoTree(
    ref: GitHubRepoRef,
    treeSha = "HEAD",
    recursive = true,
  ): Promise<GitHubRequestResult<GitHubTreeResponse>> {
    const q = recursive ? "?recursive=1" : "";
    return this.request<GitHubTreeResponse>(
      `/repos/${ref.owner}/${ref.repo}/git/trees/${treeSha}${q}`,
    );
  }

  async getFileContent(
    ref: GitHubRepoRef,
    path: string,
  ): Promise<GitHubRequestResult<GitHubFileContent>> {
    return this.request<GitHubFileContent>(
      `/repos/${ref.owner}/${ref.repo}/contents/${path}`,
    );
  }
}

export function parseGitHubRepoUrl(repoUrl: string): GitHubRepoRef {
  let url: URL;
  try {
    url = new URL(repoUrl);
  } catch {
    throw new GitHubApiError("Invalid repository URL", 400);
  }

  if (url.hostname !== "github.com") {
    throw new GitHubApiError("Only github.com URLs are supported", 400);
  }

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) {
    throw new GitHubApiError("Repository URL must include owner and name", 400);
  }

  return { owner: parts[0]!, repo: parts[1]!.replace(/\.git$/, "") };
}

export function createGitHubClient(accessToken?: string): GitHubClient {
  return new GitHubClient({ accessToken });
}