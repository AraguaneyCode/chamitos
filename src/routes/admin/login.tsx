import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { useHydrated } from "@/lib/use-hydrated";
import { loginFn } from "@/server/fns/admin-auth";

/** Only same-site admin paths are allowed as post-login destinations (no open redirect). */
const safeNext = (n: string | undefined) => (n && /^\/admin(\/[\w\-/]*)?$/.test(n) ? n : "/admin");

export const Route = createFileRoute("/admin/login")({
  validateSearch: z.object({ next: z.string().optional().catch(undefined) }),
  component: Login,
});

function Login() {
  const { next } = Route.useSearch();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hydrated = useHydrated();

  // Uncontrolled inputs read on submit: text typed before hydration is not lost.
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);
    try {
      const r = await loginFn({ data: { email, password } });
      if (r.ok) {
        await router.navigate({ href: safeNext(next), replace: true });
        return;
      }
      setError(
        r.code === "RATE_LIMITED"
          ? "Demasiados intentos. Espera unos minutos e intenta de nuevo."
          : "Correo o contraseña incorrectos.",
      );
    } catch {
      setError("No pudimos conectar. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form method="post" onSubmit={onSubmit} className="w-full max-w-sm">
        <h1 className="mb-1 text-center text-[28px] font-bold tracking-tight">Administración</h1>
        <p className="mb-8 text-center text-[15px] text-a-secondary">
          Inicia sesión para gestionar tu tienda.
        </p>
        <div className="overflow-hidden rounded-xl bg-a-grouped">
          <label className="flex min-h-11 items-center gap-3 px-4">
            <span className="w-24 shrink-0 text-[15px]">Correo</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-a-secondary"
              placeholder="tu@correo.com"
            />
          </label>
          <div className="ml-4 h-px bg-a-separator" />
          <label className="flex min-h-11 items-center gap-3 px-4">
            <span className="w-24 shrink-0 text-[15px]">Contraseña</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none"
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-3 px-4 text-[13px] text-a-red">
            {error}
          </p>
        )}
        <button
          disabled={busy || !hydrated}
          className="mt-6 min-h-11 w-full rounded-xl bg-a-accent text-[17px] font-semibold text-a-on-accent transition active:opacity-80 disabled:opacity-40"
        >
          {busy ? "Entrando…" : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
}
