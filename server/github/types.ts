export interface GitHubRateLimit {
  limit: number;
  remaining: number;
  used: number;
  reset: number;
}

export interface GitHubRepoRef {
  owner: string;
  repo: string;
}

export interface GitHubTreeEntry {
  path: string;
  mode: string;
  type: "blob" | "tree" | "commit";
  sha: string;
  size?: number;
  url?: string;
}

export interface GitHubTreeResponse {
  sha: string;
  url: string;
  tree: GitHubTreeEntry[];
  truncated: boolean;
}

export interface GitHubFileContent {
  path: string;
  sha: string;
  encoding: "base64";
  content: string;
  size: number;
}