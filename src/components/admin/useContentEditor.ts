import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { getContentFn, saveContentFn } from "@/server/fns/admin-content";
import { contentSchemas, type ContentKey, type ContentMap } from "@/shared/content";

export const contentQueryKey = ["admin", "content"] as const;

/**
 * Draft editing of a set of CMS content keys with one save for all of them.
 * Only keys that changed are sent; each is validated with its zod schema first.
 */
export function useContentEditor<K extends ContentKey>(keys: readonly K[]) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: contentQueryKey, queryFn: () => getContentFn() });
  const initial = useMemo(
    () =>
      data ? (Object.fromEntries(keys.map((k) => [k, data[k]])) as Pick<ContentMap, K>) : null,
    [data, keys],
  );
  const [draft, setDraft] = useState<Pick<ContentMap, K> | null>(initial);
  useEffect(() => setDraft(initial), [initial]);

  const changed =
    draft && initial
      ? keys.filter((k) => JSON.stringify(draft[k]) !== JSON.stringify(initial[k]))
      : [];
  const errors = new Map<K, string>();
  if (draft) {
    for (const k of changed) {
      const r = contentSchemas[k].safeParse(draft[k]);
      if (!r.success) errors.set(k, r.error.issues[0]?.message ?? "Revisa este bloque");
    }
  }

  const save = useMutation({
    mutationFn: async () => {
      for (const k of changed) await saveContentFn({ data: { key: k, value: draft![k] as never } });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: contentQueryKey });
      void qc.invalidateQueries({ queryKey: ["shell"] });
      toast.success("Cambios publicados en la tienda");
    },
    onError: () => toast.error("No se pudieron guardar los cambios"),
  });

  return {
    draft,
    set: <T extends K>(key: T, value: ContentMap[T]) =>
      setDraft((d) => (d ? { ...d, [key]: value } : d)),
    dirty: changed.length > 0,
    errors,
    saving: save.isPending,
    save: () => {
      if (errors.size) {
        toast.error("Revisa los campos marcados");
        return;
      }
      save.mutate();
    },
    discard: () => setDraft(initial),
  };
}
