import { getAppConfig } from "@server/config";

import { GitHubClient } from "./client";
import { shouldIncludeRepoPath } from "./filters";
import type { GitHubRepoRef } from "./types";

export interface RepoFileBlob {
  path: string;
  sha: string;
  content: string;
  lineCount: number;
}

export async function fetchRepoSourceFiles(
  client: GitHubClient,
  ref: GitHubRepoRef,
): Promise<{ files: RepoFileBlob[]; rateLimit?: import("./types").GitHubRateLimit }> {
  const config = getAppConfig();
  const { data: tree, rateLimit } = await client.getRepoTree(ref, "HEAD", true);

  const blobPaths = tree.tree
    .filter((e) => e.type === "blob")
    .filter((e) => shouldIncludeRepoPath(e.path, e.size))
    .slice(0, config.limits.maxSourceFiles);

  const files: RepoFileBlob[] = [];

  let lastRate = rateLimit;
  for (const entry of blobPaths) {
    const { data, rateLimit: rl } = await client.getFileContent(ref, entry.path);
    lastRate = rl ?? lastRate;

    const decoded =
      data.encoding === "base64"
        ? Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf-8")
        : data.content;

    files.push({
      path: entry.path,
      sha: data.sha,
      content: decoded,
      lineCount: decoded.split("\n").length,
    });
  }

  return { files, rateLimit: lastRate };
}