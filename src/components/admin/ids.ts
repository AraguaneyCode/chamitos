/** Stable, unique React/dnd ids for lists that may contain the same value twice (e.g. the same photo). */
export function occurrenceIds(values: string[]): string[] {
  const seen = new Map<string, number>();
  return values.map((v) => {
    const n = (seen.get(v) ?? 0) + 1;
    seen.set(v, n);
    return n === 1 ? v : `${v}#${n}`;
  });
}
