import type { AnalyzeApiError } from "@shared/pipeline";

const isDev = process.env.NODE_ENV === "development";

export function ensureNonEmptyMessage(
  message: unknown,
  fallback: string,
): string {
  const trimmed = typeof message === "string" ? message.trim() : "";
  return trimmed || fallback;
}

export function humanizeAnalyzeError(error: AnalyzeApiError): {
  title: string;
  message: string;
  code: string;
  hint?: string;
  detail?: string;
} {
  const code = error.code?.trim() || "UNKNOWN";
  const rawMessage =
    error.message?.trim() || "No error message was returned from the server.";

  const detailParts = [
    `code=${code}`,
    rawMessage,
    error.details != null ? `details=${JSON.stringify(error.details)}` : "",
  ].filter(Boolean);

  const detail = isDev ? detailParts.join("\n") : detailParts.slice(0, 2).join(" — ");

  switch (code) {
    case "UNAUTHORIZED":
      return {
        title: "Sign in required",
        code,
        message: rawMessage,
        hint: "Sign in with GitHub from the header, then click Analyze again.",
        detail,
      };
    case "GITHUB_RATE_LIMIT":
      return {
        title: "GitHub rate limit",
        code,
        message: rawMessage,
        hint: "Link GitHub in Clerk or wait for the limit to reset.",
        detail,
      };
    case "NETWORK":
      return {
        title: "Could not load analysis",
        code,
        message: rawMessage,
        hint: "Check your connection and try again.",
        detail,
      };
    case "STREAM_INCOMPLETE":
      return {
        title: "Analysis interrupted",
        code,
        message: rawMessage,
        hint: "The server stopped before returning a result. Try again in a moment.",
        detail,
      };
    case "CLERK_API":
      return {
        title: "Clerk configuration error",
        code,
        message: rawMessage,
        hint: "Check GitHub OAuth in the Clerk dashboard and try again.",
        detail,
      };
    case "INVALID_RESPONSE":
      return {
        title: "Could not load analysis",
        code,
        message: rawMessage,
        hint: "If this persists, refresh the page and confirm you are signed in.",
        detail,
      };
    default:
      return {
        title: code === "UNKNOWN" ? "Something went wrong" : "Analysis failed",
        code,
        message: rawMessage,
        detail,
      };
  }
}