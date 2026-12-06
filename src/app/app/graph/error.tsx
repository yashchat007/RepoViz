"use client";

import { useEffect } from "react";

import { GraphErrorState } from "@/components/graph/graph-error-state";

export default function GraphRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error("Graph workspace render error", error);
    }
  }, [error]);

  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <GraphErrorState
        message={
          isDev
            ? `${error.message}${error.digest ? `\nDigest: ${error.digest}` : ""}`
            : "The graph workspace crashed while rendering. Try again or refresh the page."
        }
        onRetry={reset}
      />
    </div>
  );
}