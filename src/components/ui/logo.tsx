import Link from "next/link";

interface LogoProps {
  href?: string;
  className?: string;
}

export function Logo({ href = "/", className = "" }: LogoProps) {
  const mark = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className="size-7 rounded-md shrink-0 flex items-center justify-center"
        style={{ backgroundColor: "var(--accent)" }}
        aria-hidden
      >
        <span className="font-mono text-[11px] font-bold leading-none text-[var(--accent-on)] tracking-tighter">
          &gt;&gt;
        </span>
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
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 rounded"
      >
        {mark}
      </Link>
    );
  }

  return mark;
}