import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/** A single headline number with its label (not a chart). */
export function KpiTile({
  label,
  value,
  detail,
  to,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  to?: string;
}) {
  const body = (
    <>
      <p className="text-[13px] text-a-secondary">{label}</p>
      <p className="mt-1 text-[28px] font-semibold leading-tight tracking-tight tabular-nums">
        {value}
      </p>
      {detail && <p className="mt-0.5 text-[13px] text-a-secondary">{detail}</p>}
    </>
  );
  return to ? (
    <Link to={to} className="block rounded-xl bg-a-grouped p-4 transition active:opacity-70">
      {body}
    </Link>
  ) : (
    <div className="rounded-xl bg-a-grouped p-4">{body}</div>
  );
}
