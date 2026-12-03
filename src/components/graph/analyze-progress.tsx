import type { AnalyzeProgressEvent } from "@shared/pipeline";

interface AnalyzeProgressProps {
  progress: AnalyzeProgressEvent | null;
}

export function AnalyzeProgress({ progress }: AnalyzeProgressProps) {
  const percent = progress?.percent ?? 8;
  const message = progress?.message ?? "Starting analysis…";

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-4 p-8">
      <div className="w-full max-w-md repoviz-frosted rounded-panel p-5">
        <p className="text-sm text-[var(--text-primary)] font-medium">{message}</p>
        <div className="mt-3 h-2 rounded-full bg-[var(--border-panel)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${percent}%`,
              background: "var(--file-fill)",
            }}
          />
        </div>
        <p className="mt-2 text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
          {percent}%
        </p>
      </div>
    </div>
  );
}