import { z } from "zod";

const OWNER_REPO = /^[\w.-]+\/[\w.-]+$/;

function isGithubRepoUrl(value: string): boolean {
  const trimmed = value.trim();
  if (OWNER_REPO.test(trimmed.replace(/^\//, ""))) return true;
  try {
    const u = new URL(trimmed);
    if (!u.hostname.replace(/^www\./, "").endsWith("github.com")) {
      return false;
    }
    const parts = u.pathname.split("/").filter(Boolean);
    return parts.length >= 2;
  } catch {
    return false;
  }
}

export const githubRepoUrlSchema = z
  .string()
  .trim()
  .min(3, "Repository URL is too short")
  .max(512, "Repository URL is too long")
  .refine(isGithubRepoUrl, {
    message: "Use a GitHub URL or owner/repo (e.g. facebook/react)",
  });

export const analyzeRequestBodySchema = z.object({
  repoUrl: githubRepoUrlSchema.optional(),
});

export function normalizeGithubRepoUrl(input: string): string {
  const trimmed = input.trim();
  if (trimmed.startsWith("http")) return trimmed;
  const slug = trimmed.replace(/^\//, "");
  return `https://github.com/${slug}`;
}