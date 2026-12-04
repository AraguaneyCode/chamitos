import { useBlocker } from "@tanstack/react-router";

import { useHydrated } from "@/lib/use-hydrated";

type Props = { dirty: boolean; saving: boolean; onSave: () => void; onDiscard: () => void };

/** Floating bar shown only while there are unsaved changes. */
export function SaveBarView({ dirty, saving, onSave, onDiscard }: Props) {
  // Not server-rendered: a click before hydration would do nothing.
  const hydrated = useHydrated();
  if (!dirty || !hydrated) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+72px)] z-40 flex justify-center px-4 md:bottom-6 md:pl-[260px]">
      <div
        className="a-material pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-a-separator p-2 pl-4 shadow-lg"
        role="region"
        aria-label="Cambios sin guardar"
      >
        <p className="flex-1 text-[15px] text-a-secondary">Cambios sin guardar</p>
        <button
          onClick={onDiscard}
          disabled={saving}
          className="min-h-11 rounded-xl px-3 text-[15px] font-medium text-a-accent-text disabled:opacity-40"
        >
          Descartar
        </button>
        <button
          onClick={onSave}
          disabled={saving}
          className="min-h-11 rounded-xl bg-a-accent px-4 text-[15px] font-semibold text-a-on-accent disabled:opacity-50"
        >
          {saving ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}

/** Save bar plus a guard that asks before leaving the page with unsaved changes. */
export function SaveBar(props: Props) {
  useBlocker({
    shouldBlockFn: () => !window.confirm("Tienes cambios sin guardar. ¿Salir de todas formas?"),
    enableBeforeUnload: () => props.dirty && !props.saving,
    // Off while saving so the post-save navigation (e.g. new → /productos/42) isn't blocked.
    disabled: !props.dirty || props.saving,
  });
  return <SaveBarView {...props} />;
}
