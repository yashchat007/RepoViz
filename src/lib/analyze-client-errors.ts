import type { AnalyzeApiError } from "@shared/pipeline";

const isDev = process.env.NODE_ENV === "development";

export function humanizeAnalyzeError(error: AnalyzeApiError): {
  title: string;
  message: string;
  hint?: string;
  detail?: string;
} {
  const detail = isDev
    ? [error.code, error.message, error.details ? JSON.stringify(error.details) : ""]
        .filter(Boolean)
        .join(" — ")
    : undefined;

  switch (error.code) {
    case "UNAUTHORIZED":
      return {
        title: "Sign in required",
        message: isDev
          ? error.message
          : "Your session may have expired. Sign in again and retry.",
        hint: "Use Sign in with GitHub in the header.",
        detail,
      };
    case "GITHUB_RATE_LIMIT":
      return {
        title: "GitHub rate limit",
        message: error.message,
        hint: "Link GitHub in Clerk or wait for the limit to reset.",
        detail,
      };
    case "NETWORK":
      return {
        title: isDev ? "Network / parse error" : "Could not load analysis",
        message: isDev
          ? error.message
          : "We could not read the analysis stream. Check your connection and try again.",
        detail,
      };
    case "STREAM_INCOMPLETE":
      return {
        title: "Analysis interrupted",
        message: isDev
          ? error.message
          : "The server stopped before returning results. Try again in a moment.",
        detail,
      };
    case "INVALID_RESPONSE":
      return {
        title: isDev ? "Invalid server response" : "Could not load analysis",
        message: isDev
          ? error.message
          : "The app received an unexpected response instead of analysis data. Refresh and sign in again.",
        hint: "If this persists on production, confirm Clerk production keys and GitHub OAuth.",
        detail,
      };
    default:
      return {
        title: isDev ? `Error (${error.code})` : "Analysis failed",
        message: isDev ? error.message : error.message || "Something went wrong while analyzing the repo.",
        detail,
      };
  }
}