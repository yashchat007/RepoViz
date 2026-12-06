"use client";

import { useEffect, useRef } from "react";

type Strand = {
  phase: number;
  speed: number;
  offset: number;
  hueMix: number;
  width: number;
};

function buildStrands(count: number): Strand[] {
  return Array.from({ length: count }, (_, i) => ({
    phase: (i / count) * Math.PI * 2,
    speed: 0.12 + (i % 5) * 0.02,
    offset: i * 0.37,
    hueMix: i % 3 === 0 ? 0.35 : 0.08,
    width: 0.55 + (i % 4) * 0.12,
  }));
}

export function AmbientSwirl({ vivid = false }: { vivid?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useRef(false);
  const pointer = useRef({ x: 0.5, y: 0.5 });
  const interacting = useRef(false);

  useEffect(() => {
    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointer.current = {
        x: e.clientX / Math.max(window.innerWidth, 1),
        y: e.clientY / Math.max(window.innerHeight, 1),
      };
    };
    const onGraph = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean }>).detail;
      interacting.current = detail?.active ?? false;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("repoviz-graph-interacting", onGraph);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("repoviz-graph-interacting", onGraph);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const strands = buildStrands(22);
    let raf = 0;
    let t0 = performance.now();
    let running = !document.hidden;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const onVis = () => {
      running = !document.hidden;
      if (running) {
        t0 = performance.now();
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    const draw = (now: number) => {
      if (!running || interacting.current) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const time = reducedMotion.current ? 0 : (now - t0) * 0.001;
      const boost = vivid ? 1.1 : 0.95;
      const px = pointer.current.x;
      const py = pointer.current.y;

      ctx.globalCompositeOperation = "lighter";

      for (const s of strands) {
        const drift = reducedMotion.current
          ? 0
          : Math.sin(time * s.speed + s.phase) * 0.08 + (px - 0.5) * 0.04;
        const cx = w * (0.12 + drift);
        const cy = h * (0.92 + Math.sin(s.phase) * 0.04 + (py - 0.5) * 0.02);
        const ex = w * (0.92 + Math.cos(s.phase * 0.5) * 0.03);
        const ey = h * (0.08 + s.offset * 0.02);

        const cp1x = w * (0.35 + Math.sin(time * 0.15 + s.offset) * 0.06 + (px - 0.5) * 0.05);
        const cp1y = h * (0.55 + Math.cos(s.offset) * 0.08);
        const cp2x = w * (0.72 + Math.cos(time * 0.12 + s.phase) * 0.05);
        const cp2y = h * (0.22 + Math.sin(s.phase + time * 0.1) * 0.06);

        const lime = `rgba(192,240,70,${(0.28 + s.width * 0.06) * boost})`;
        const teal = `rgba(100,220,200,${(0.12 + s.hueMix) * boost})`;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ex, ey);
        ctx.strokeStyle = lime;
        ctx.lineWidth = s.width;
        ctx.shadowColor = "rgba(192,240,70,0.5)";
        ctx.shadowBlur = 10 * boost;
        ctx.stroke();

        if (s.hueMix > 0.2) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.bezierCurveTo(cp1x, cp1y + 12, cp2x - 20, cp2y + 8, ex, ey + 6);
          ctx.strokeStyle = teal;
          ctx.lineWidth = s.width * 0.65;
          ctx.shadowBlur = 8;
          ctx.stroke();
        }
      }

      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = "source-over";

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [vivid]);

  return (
    <div
      className={[
        "repoviz-ambient-swirl pointer-events-none fixed inset-0 z-0",
        vivid ? "repoviz-ambient-swirl--vivid" : "",
      ].join(" ")}
      aria-hidden
    >
      <canvas ref={canvasRef} className="h-full w-full" style={{ willChange: "transform" }} />
    </div>
  );
}