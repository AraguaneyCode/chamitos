import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { getSettingsFn, saveSettingsFn } from "@/server/fns/admin-settings";
import { settingsInputSchema, type SettingsInput } from "@/shared/product";

const KEY = ["admin", "settings"] as const;

/** Draft editing of store settings; each screen edits a subset but saves the whole row. */
export function useSettingsEditor() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: () => getSettingsFn() });
  const [draft, setDraft] = useState<SettingsInput | null>(data ?? null);
  useEffect(() => setDraft(data ?? null), [data]);
  const parsed = draft ? settingsInputSchema.safeParse(draft) : null;
  const errors = new Map<string, string>();
  if (parsed && !parsed.success)
    for (const i of parsed.error.issues) errors.set(String(i.path[0]), i.message);
  const save = useMutation({
    mutationFn: () => saveSettingsFn({ data: draft! }),
    onSuccess: (s) => {
      qc.setQueryData(KEY, s);
      void qc.invalidateQueries({ queryKey: ["shell"] });
    },
  });
  return {
    draft,
    set: (patch: Partial<SettingsInput>) => setDraft((d) => (d ? { ...d, ...patch } : d)),
    errors,
    dirty: !!draft && JSON.stringify(draft) !== JSON.stringify(data),
    save,
    discard: () => setDraft(data ?? null),
  };
}
