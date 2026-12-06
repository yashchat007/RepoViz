import { getAppConfig } from "@server/config";
import { rankRepoPaths } from "@shared/repo-paths";

import { GitHubClient } from "./client";
import { shouldIncludeRepoPath } from "./filters";
import type { GitHubRepoRef } from "./types";
import type { GitHubAccessMode } from "./resolve-client";

export interface RepoFileBlob {
  path: string;
  sha: string;
  content: string;
  lineCount: number;
}

export function maxSourceFilesForGithubMode(mode: GitHubAccessMode): number {
  const config = getAppConfig();
  const envCap = config.limits.maxSourceFiles;
  if (mode === "oauth") {
    return Math.max(envCap, 80);
  }
  return envCap;
}

export async function fetchRepoSourceFiles(
  client: GitHubClient,
  ref: GitHubRepoRef,
  options?: { githubMode?: GitHubAccessMode },
): Promise<{ files: RepoFileBlob[]; rateLimit?: import("./types").GitHubRateLimit }> {
  const mode = options?.githubMode ?? "anonymous";
  const maxFiles = maxSourceFilesForGithubMode(mode);
  const { data: tree, rateLimit } = await client.getRepoTree(ref, "HEAD", true);

  const eligible = tree.tree
    .filter((e) => e.type === "blob")
    .filter((e) => shouldIncludeRepoPath(e.path, e.size))
    .map((e) => e.path);

  const ranked = rankRepoPaths(eligible);
  const blobPaths = ranked.slice(0, maxFiles);

  const files: RepoFileBlob[] = [];

  let lastRate = rateLimit;
  for (const path of blobPaths) {
    const { data, rateLimit: rl } = await client.getFileContent(ref, path);
    lastRate = rl ?? lastRate;

    const decoded =
      data.encoding === "base64"
        ? Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf-8")
        : data.content;

    files.push({
      path,
      sha: data.sha,
      content: decoded,
      lineCount: decoded.split("\n").length,
    });
  }

  return { files, rateLimit: lastRate };
}