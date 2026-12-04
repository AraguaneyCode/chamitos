import { useEffect, useState } from "react";

/**
 * False during SSR and until React has hydrated. Submit buttons stay disabled until then,
 * so a form can't fall back to a native submit that would put its fields in the URL.
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
