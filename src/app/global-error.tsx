"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0b0c09] text-[#f2f3ee] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-lg font-semibold">RepoViz couldn’t load</h1>
          <p className="text-sm opacity-80">
            A critical error occurred. Refresh the page or try again in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#c0f046] text-[#0b0c09] px-4 py-2 text-sm font-semibold"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}