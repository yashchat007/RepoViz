const ANONYMOUS_GITHUB_PATTERNS = [
  /^using unauthenticated github api/i,
  /^github: unauthenticated/i,
  /^github oauth token unavailable/i,
];

function normalizeNotice(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function isAnonymousGithubNotice(text: string): boolean {
  return ANONYMOUS_GITHUB_PATTERNS.some((re) => re.test(text));
}

export function collectWorkspaceNotices(options: {
  warnings: string[];
  geminiMode?: "live" | "mock";
  githubAuth?: "oauth" | "anonymous";
}): string[] {
  const { warnings, geminiMode, githubAuth } = options;
  const out: string[] = [];
  const seen = new Set<string>();

  const push = (line: string) => {
    const n = normalizeNotice(line);
    if (!n || seen.has(n)) return;
    seen.add(n);
    out.push(n);
  };

  let sawAnonymousGithub = githubAuth === "anonymous";

  for (const w of warnings) {
    if (isAnonymousGithubNotice(w)) {
      if (!sawAnonymousGithub) {
        sawAnonymousGithub = true;
        push(
          "GitHub: unauthenticated (60 req/h). Sign in with GitHub for higher limits.",
        );
      }
      continue;
    }
    push(w);
  }

  if (githubAuth === "anonymous" && !sawAnonymousGithub) {
    push("GitHub: unauthenticated (60 req/h). Sign in with GitHub for higher limits.");
  }

  if (geminiMode === "mock") {
    push(
      "Summaries are mock — add GEMINI_API_KEY for live beginner-friendly text.",
    );
  }

  return out;
}