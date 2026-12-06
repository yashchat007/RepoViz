const ANONYMOUS_GITHUB_PATTERNS = [
  /^using unauthenticated github api/i,
  /^github: unauthenticated/i,
  /^github oauth token unavailable/i,
];

const AI_LIMIT_PATTERNS = [
  /free ai limit reached/i,
  /free-tier ai limit/i,
  /daily limit reached/i,
  /groq free tier/i,
];

const TIME_BUDGET_PATTERN = /analysis time budget reached/i;

const RAW_AI_BATCH_FAILURE = /^ai summarizer failed for a batch/i;

function normalizeNotice(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

function isAnonymousGithubNotice(text: string): boolean {
  return ANONYMOUS_GITHUB_PATTERNS.some((re) => re.test(text));
}

function isAiLimitNotice(text: string): boolean {
  return AI_LIMIT_PATTERNS.some((re) => re.test(text));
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
  let sawAiLimit = false;
  let sawTimeBudget = false;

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

    if (isAiLimitNotice(w)) {
      sawAiLimit = true;
      continue;
    }

    if (TIME_BUDGET_PATTERN.test(w)) {
      sawTimeBudget = true;
      continue;
    }

    if (RAW_AI_BATCH_FAILURE.test(w)) {
      push("Some files could not be summarized; they are marked not summarized in the graph.");
      continue;
    }

    push(w);
  }

  if (sawAiLimit) {
    push("Free AI limit reached for today; some files are not summarized");
  }

  if (sawTimeBudget) {
    push("Analysis time budget reached; some files are not summarized");
  }

  if (githubAuth === "anonymous" && !sawAnonymousGithub) {
    push("GitHub: unauthenticated (60 req/h). Sign in with GitHub for higher limits.");
  }

  if (geminiMode === "mock") {
    push(
      "Summaries are mock — add GROQ_API_KEY (primary) or GEMINI_API_KEY (fallback).",
    );
  }

  return out;
}