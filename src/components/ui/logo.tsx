import Link from "next/link";

interface LogoProps {
  href?: string;
  className?: string;
}

export function Logo({ href = "/", className = "" }: LogoProps) {
  const mark = (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className="size-7 rounded-lg shrink-0 flex items-center justify-center"
        style={{ backgroundColor: "var(--accent)" }}
        aria-hidden
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M2 10V4l5-2 5 2v6l-5 2-5-2z"
            stroke="#1a1814"
            strokeWidth="1.2"
            fill="none"
          />
        </svg>
      </span>
      <span className="font-semibold text-[15px] tracking-tight text-[var(--text-primary)]">
        RepoViz
      </span>
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 rounded"
      >
        {mark}
      </Link>
    );
  }

  return mark;
}