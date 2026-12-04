import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";

import { formatMoney } from "@/shared/money";

const dayFmt = new Intl.DateTimeFormat("es-VE", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const label = (ymd: string) => dayFmt.format(new Date(`${ymd}T12:00:00Z`));
const axisMoney = (cents: number) =>
  cents >= 100_000 ? `$${Math.round(cents / 100_000)}k` : `$${Math.round(cents / 100)}`;

function Tip({ active, payload }: TooltipProps<number, string>) {
  const p = payload?.[0];
  if (!active || !p) return null;
  return (
    <div className="rounded-lg bg-a-elevated px-3 py-2 text-[13px] shadow-lg ring-1 ring-a-separator">
      <p className="text-a-secondary">{label(String(p.payload.date))}</p>
      <p className="font-semibold tabular-nums text-a-label">{formatMoney(Number(p.value))}</p>
    </div>
  );
}

/** Daily sales, last 30 days. One series → one hue, no legend; the section title names it. */
export function SalesChart({ data }: { data: { date: string; totalCents: number }[] }) {
  const total = data.reduce((a, d) => a + d.totalCents, 0);
  const best = data.reduce(
    (m, d) => (d.totalCents > m.totalCents ? d : m),
    data[0] ?? { date: "", totalCents: 0 },
  );
  return (
    <figure>
      <div
        className="h-56"
        role="img"
        aria-label={`Ventas de los últimos 30 días: ${formatMoney(total)} en total${best.totalCents ? `; el mejor día fue ${label(best.date)} con ${formatMoney(best.totalCents)}` : ""}.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
            barCategoryGap={2}
          >
            <CartesianGrid vertical={false} stroke="var(--a-separator)" />
            <XAxis
              dataKey="date"
              tickFormatter={label}
              interval={6}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--a-secondary)", fontSize: 12 }}
            />
            <YAxis
              width={44}
              tickFormatter={axisMoney}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--a-secondary)", fontSize: 12 }}
              allowDecimals={false}
            />
            <Tooltip content={<Tip />} cursor={{ fill: "var(--a-fill)" }} />
            <Bar
              dataKey="totalCents"
              fill="var(--a-accent)"
              radius={[4, 4, 0, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 px-1 text-[13px] text-a-secondary">
        <summary className="cursor-pointer">Ver como tabla</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr>
              <th className="py-1 text-left font-medium">Día</th>
              <th className="py-1 text-right font-medium">Ventas</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.totalCents > 0)
              .map((d) => (
                <tr key={d.date} className="border-t border-a-separator">
                  <td className="py-1">{label(d.date)}</td>
                  <td className="py-1 text-right tabular-nums text-a-label">
                    {formatMoney(d.totalCents)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
