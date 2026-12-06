"use client";

import { useEffect, useMemo, useState } from "react";

import type { AnalyzeProgressEvent } from "@shared/pipeline";

interface AnalyzeProgressProps {
  progress: AnalyzeProgressEvent | null;
}

function parseBatchLabel(message: string): string | null {
  const groq = message.match(/^(groq|gemini)\s*\/\s*([^,]+),\s*batch\s*(\d+)\/(\d+)/i);
  if (groq) {
    return `${groq[1]!.toLowerCase()} / ${groq[2]!.trim()} · ${groq[3]}/${groq[4]}`;
  }
  const legacy = message.match(/(Gemini|Mock) batch (\d+)\/(\d+)/i);
  if (!legacy) return null;
  const kind = legacy[1]!.toLowerCase() === "gemini" ? "gemini" : "mock";
  return `${kind} batch ${legacy[2]}/${legacy[3]}`;
}

export function AnalyzeProgress({ progress }: AnalyzeProgressProps) {
  const percent = progress?.percent ?? 6;
  const message = progress?.message ?? "starting analysis…";
  const batchLabel = useMemo(() => parseBatchLabel(message), [message]);

  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!progress?.message) return;
    const stamp = new Date().toLocaleTimeString("en-GB", { hour12: false });
    setLog((prev) => [...prev.slice(-5), `${stamp}  ${progress.message.toLowerCase()}`]);
  }, [progress?.message]);

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-4 p-8 relative z-[3]">
      <label className="repoviz-mono-chip inline-flex items-center gap-1.5">
        <span className="repoviz-status-dot animate-pulse" aria-hidden />
        running
      </label>
      <div className="w-full max-w-md repoviz-frosted rounded-2xl p-5 border border-[var(--border-panel)]">
        <p className="font-mono text-[11px] lowercase text-[var(--text-muted)]">
          {batchLabel ?? progress?.stage?.replace(/_/g, " ") ?? "pipeline"}
        </p>
        <p className="mt-1 text-sm text-[var(--text-primary)]">{message}</p>
        <div className="mt-4 h-1.5 rounded-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${percent}%`,
              background: "var(--accent)",
              boxShadow: "0 0 12px var(--accent-glow)",
            }}
          />
        </div>
        <p className="mt-2 font-mono text-[11px] text-[var(--accent)] tabular-nums">
          {percent}%
        </p>
        {log.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-[var(--border-panel)] pt-3 max-h-28 overflow-y-auto text-left">
            {log.map((line) => (
              <li key={line} className="font-mono text-[10px] text-[var(--text-muted)]">
                {line}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}