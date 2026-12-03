import Link from "next/link";

interface LogoProps {
  href?: string;
  className?: string;
}

export function Logo({ href = "/", className = "" }: LogoProps) {
  const mark = (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className="size-7 rounded-md shrink-0"
        style={{ backgroundColor: "var(--accent-peach)" }}
        aria-hidden
      />
      <span className="font-semibold text-[15px] tracking-tight text-foreground">
        RepoViz
      </span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-peach/60 rounded">
        {mark}
      </Link>
    );
  }

  return mark;
}