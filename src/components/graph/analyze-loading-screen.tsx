"use client";

import { useEffect, useMemo, useState } from "react";

import type { AnalyzeProgressEvent } from "@shared/pipeline";

import { formatCoverageLine } from "@shared/coverage";

import {
  ANALYZE_TIMELINE,
  GRAPH_READING_TIPS,
  resolveTimelineState,
} from "@/lib/analyze-timeline";
import { usePageVisible, usePrefersReducedMotion } from "@/hooks/use-page-visible";

import { PanelErrorBoundary } from "@/components/ui/panel-error-boundary";

import { StreamingGraphLayer } from "./streaming-graph-layer";

const HEARTBEAT_MS = 8_000;

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${r.toString().padStart(2, "0")}` : `${r}s`;
}

function estimateRemainingMs(
  percent: number,
  elapsedMs: number,
): number | null {
  if (percent <= 4 || percent >= 98) return null;
  const rate = elapsedMs / percent;
  return Math.max(0, rate * (100 - percent));
}

interface AnalyzeLoadingScreenProps {
  progress: AnalyzeProgressEvent | null;
  fileGraphNodeCount: number;
  readyCount: number;
  readyPaths: ReadonlySet<string>;
  fileGraph: import("@shared/types").FileGraph;
  startedAt: number;
  lastEventAt: number;
  currentFileLabel: string | null;
  partialNotice: string | null;
  layoutActive: boolean;
  selectedPath: string | null;
  onSelectFile: (path: string) => void;
  onCancel: () => void;
  finishing?: boolean;
}

export function AnalyzeLoadingScreen({
  progress,
  fileGraphNodeCount,
  readyCount,
  readyPaths,
  fileGraph,
  startedAt,
  lastEventAt,
  currentFileLabel,
  partialNotice,
  layoutActive,
  selectedPath,
  onSelectFile,
  onCancel,
  finishing,
}: AnalyzeLoadingScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const pageVisible = usePageVisible();
  const [now, setNow] = useState(Date.now());
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (reducedMotion || !pageVisible) return;
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % GRAPH_READING_TIPS.length);
    }, 12_000);
    return () => clearInterval(id);
  }, [pageVisible, reducedMotion]);

  const elapsedMs = now - startedAt;
  const percent = progress?.percent ?? 6;
  const remainingMs = estimateRemainingMs(percent, elapsedMs);
  const staleMs = now - lastEventAt;
  const heartbeat = staleMs > HEARTBEAT_MS;

  const { currentIndex, completedThrough } = useMemo(
    () => resolveTimelineState(progress, { layoutActive }),
    [layoutActive, progress],
  );

  const batchLabel = useMemo(() => {
    if (!progress?.batchIndex || !progress.batchTotal) return null;
    const provider = progress.summaryProvider ?? "ai";
    const model = progress.summaryModel ?? "model";
    return `${provider} / ${model}, batch ${progress.batchIndex}/${progress.batchTotal}`;
  }, [progress]);

  return (
    <div className="absolute inset-0 z-[4] flex flex-col min-h-0">
      <div className="flex-1 min-h-0 relative">
        <PanelErrorBoundary name="Loading graph">
          <StreamingGraphLayer
            fileGraph={fileGraph}
            readyPaths={readyPaths}
            selectedPath={selectedPath}
            onSelectFile={onSelectFile}
            paused={!pageVisible}
          />
        </PanelErrorBoundary>
      </div>

      <div
        className={[
          "pointer-events-none absolute inset-x-0 bottom-0 p-3 md:p-4",
          "transition-opacity duration-500",
          finishing ? "opacity-0" : "opacity-100",
        ].join(" ")}
      >
        <div className="pointer-events-auto mx-auto max-w-3xl repoviz-frosted rounded-2xl border border-[var(--border-panel)] shadow-[0_0_40px_rgba(0,0,0,0.35)] overflow-hidden">
          {partialNotice && (
            <div className="px-4 py-2 border-b border-[var(--border-panel)] bg-[rgba(192,240,70,0.06)]">
              <p className="font-mono text-[11px] text-[var(--accent)] lowercase">
                {partialNotice}
              </p>
            </div>
          )}

          <div className="px-4 py-3 border-b border-[var(--border-panel)]">
            <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {ANALYZE_TIMELINE.map((step, index) => {
                const done = index <= completedThrough;
                const current = index === currentIndex;
                return (
                  <li key={step.id} className="flex items-center gap-2">
                    <span
                      className={[
                        "inline-flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-mono",
                        done
                          ? "border-[var(--accent)] bg-[rgba(192,240,70,0.15)] text-[var(--accent)]"
                          : "border-[var(--border-panel)] text-[var(--text-muted)]",
                        current && !reducedMotion ? "repoviz-timeline-pulse" : "",
                      ].join(" ")}
                      aria-hidden
                    >
                      {done ? "✓" : current ? "•" : index + 1}
                    </span>
                    <span
                      className={[
                        "font-mono text-[10px] lowercase",
                        current ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]",
                      ].join(" ")}
                    >
                      {step.label}
                      {current && batchLabel && step.id === "ai" ? ` · ${batchLabel}` : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="px-4 py-3 grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
            <div className="min-w-0">
              <p className="font-mono text-[10px] text-[var(--text-muted)] lowercase truncate">
                {currentFileLabel
                  ? `lighting up ${currentFileLabel}`
                  : (progress?.message ?? "starting analysis…")}
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)] truncate">
                {fileGraphNodeCount > 0
                  ? formatCoverageLine({ mapped: fileGraphNodeCount, summarized: readyCount })
                  : "mapping source files…"}
                {remainingMs != null ? ` · ~${formatDuration(remainingMs)} left` : ""}
                {" · "}
                elapsed {formatDuration(elapsedMs)}
              </p>
              <div className="mt-2 h-1 rounded-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${percent}%`,
                    background: "var(--accent)",
                    boxShadow: "0 0 10px var(--accent-glow)",
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="justify-self-end font-mono text-[11px] lowercase px-3 py-1.5 rounded-full border border-[var(--border-panel)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[rgba(255,255,255,0.18)] transition-colors"
            >
              cancel
            </button>
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--border-panel)] bg-[rgba(0,0,0,0.15)]">
            {heartbeat ? (
              <p className="font-mono text-[10px] text-[var(--text-secondary)] lowercase">
                still working
                {progress?.batchIndex ? ` on batch ${progress.batchIndex}` : ""} — AI calls can take
                up to ~40s…
              </p>
            ) : (
              <p className="font-mono text-[10px] text-[var(--text-muted)] lowercase">
                tip: {GRAPH_READING_TIPS[tipIndex]}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}