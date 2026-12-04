/** Formats integer USD cents the Venezuelan way: 125000 → "$1.250,00". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const frac = (abs % 100).toString().padStart(2, "0");
  return `${sign}$${whole},${frac}`;
}

/**
 * Parses what an admin types into a price field: "3,50", "3.50", "$12", "1.250,00", "1,250.00".
 * The last separator followed by 1–2 digits is the decimal mark; others must group thousands.
 * Returns cents, null for an empty field, undefined when it can't be read.
 */
export function parseMoneyInput(input: string): number | null | undefined {
  const s = input.replace(/[\s$]/g, "");
  if (!s) return null;
  if (!/^\d[\d.,]*$/.test(s)) return undefined;
  const m = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(s)!;
  const whole = m[1]!;
  const frac = m[2] ?? "";
  if (!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(whole)) return undefined;
  if (/[.,]/.test(whole) && new Set(whole.match(/[.,]/g)).size > 1) return undefined;
  return Number(whole.replace(/[.,]/g, "")) * 100 + Number(frac.padEnd(2, "0") || 0);
}

/** Cents → editable text ("3,50"); null → "". */
export function centsToInput(cents: number | null): string {
  return cents === null ? "" : formatMoney(cents).slice(1);
}
