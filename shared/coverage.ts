/** Shared ingest + analysis coverage reporting for client and server. */

export type NotSummarizedReason =
  | "no_api_key"
  | "summarizer_error"
  | "time_budget"
  | "ai_limit"
  | "file_cap"
  | "pending";

export interface RepoIngestReport {
  /** Paths loaded into the analysis (graph + tree). */
  mappedCount: number;
  /** All blob paths matching source rules before ingest cap. */
  eligibleInRepoCount: number;
  /** Paths skipped only because of REPOVIZ_MAX_FILES / OAuth ingest cap. */
  omittedDueToIngestCap: string[];
  exclusionRules: readonly string[];
}

export interface RepoAnalysisCoverage {
  mapped: number;
  summarized: number;
  eligibleInRepo: number;
  ingestCapOmitted: number;
  validationWarnings: string[];
}

export function formatCoverageLine(coverage: Pick<RepoAnalysisCoverage, "mapped" | "summarized">): string {
  const { mapped, summarized } = coverage;
  return `${mapped}/${mapped} files mapped, ${summarized} summarized`;
}

export function notSummarizedReasonLabel(reason: NotSummarizedReason): string {
  switch (reason) {
    case "no_api_key":
      return "Not summarized — add GROQ_API_KEY or GEMINI_API_KEY for AI summaries.";
    case "summarizer_error":
      return "Not summarized — the AI summarizer could not complete this file.";
    case "time_budget":
      return "Not summarized — analysis stopped early (server time budget).";
    case "ai_limit":
      return "Not summarized — free AI daily limit reached.";
    case "file_cap":
      return "Not summarized — file was outside the summarize priority cap.";
    case "pending":
      return "Summarizing…";
    default:
      return "Not summarized.";
  }
}