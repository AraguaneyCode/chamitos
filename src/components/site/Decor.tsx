export function CloudEdge({
  className = "",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={`block h-12 w-full md:h-20 ${flip ? "rotate-180" : ""} ${className}`}
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M0 80V50c40-30 90-30 120 0 30-35 100-35 130 0 35-40 110-40 140 0 30-30 90-30 120 0 40-40 120-40 150 0 30-30 90-30 120 0 35-38 105-38 140 0 30-30 95-30 125 0 40-40 115-40 150 0 30-30 95-30 125 0 30-30 80-30 120 0v30Z"
      />
    </svg>
  );
}
export function Sun({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`text-sunny ${className}`} aria-hidden>
      <circle cx="32" cy="32" r="12" fill="currentColor" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect
          key={i}
          x="30"
          y="4"
          width="4"
          height="10"
          rx="2"
          fill="currentColor"
          transform={`rotate(${i * 45} 32 32)`}
        />
      ))}
    </svg>
  );
}
export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      <Sun className="mx-auto mb-2 h-8 w-8" />
      <h2 className="text-3xl font-semibold text-foreground md:text-4xl">{title}</h2>
      {sub && <p className="mx-auto mt-2 max-w-xl text-muted-foreground">{sub}</p>}
    </div>
  );
}
