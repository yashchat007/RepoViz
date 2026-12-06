export function AmbientRibbons({ intense = false }: { intense?: boolean }) {
  return (
    <div
      className={[
        "repoviz-ambient pointer-events-none fixed inset-0 z-0 overflow-hidden",
        intense ? "repoviz-ambient--intense" : "",
      ].join(" ")}
      aria-hidden
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="ribbon-a" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(192,240,70,0)" />
            <stop offset="45%" stopColor="rgba(192,240,70,0.38)" />
            <stop offset="100%" stopColor="rgba(120,220,180,0.16)" />
          </linearGradient>
          <linearGradient id="ribbon-b" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(140,200,255,0)" />
            <stop offset="50%" stopColor="rgba(192,240,70,0.22)" />
            <stop offset="100%" stopColor="rgba(192,240,70,0)" />
          </linearGradient>
          <filter id="ribbon-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="28" />
          </filter>
        </defs>
        <g filter="url(#ribbon-blur)" className="repoviz-ambient-track-a">
          <path
            d="M-80 120 C 200 40, 420 200, 640 80 S 1100 40, 1280 160"
            stroke="url(#ribbon-a)"
            strokeWidth="1.2"
            opacity="0.9"
          />
          <path
            d="M-40 620 C 260 520, 480 680, 720 560 S 1080 480, 1240 640"
            stroke="url(#ribbon-b)"
            strokeWidth="1"
            opacity="0.75"
          />
        </g>
        <g filter="url(#ribbon-blur)" className="repoviz-ambient-track-b">
          <path
            d="M 80 0 C 320 180, 520 20, 760 140 S 1040 300, 1200 120"
            stroke="url(#ribbon-a)"
            strokeWidth="0.9"
            opacity="0.55"
          />
        </g>
      </svg>
    </div>
  );
}