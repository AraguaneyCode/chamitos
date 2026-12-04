import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  buttonDestructive,
  buttonPrimary,
  FormRow,
  GroupedSection,
  inputClass,
  PageHeader,
} from "@/components/admin/Grouped";
import { changePasswordFn, logoutFn } from "@/server/fns/admin-auth";

export const Route = createFileRoute("/admin/_authed/ajustes/cuenta")({
  component: Account,
});

function Account() {
  const { admin } = Route.useRouteContext();
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const change = useMutation({
    mutationFn: () => changePasswordFn({ data: { current, next } }),
    onSuccess: (r) => {
      if (!r.ok) return void toast.error("La contraseña actual no es correcta");
      toast.success("Contraseña actualizada");
      setCurrent("");
      setNext("");
    },
  });
  return (
    <>
      <PageHeader title="Mi cuenta" subtitle={`${admin.name} · ${admin.email}`} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change.mutate();
        }}
      >
        <GroupedSection title="Cambiar contraseña" footer="Mínimo 10 caracteres.">
          <input type="text" autoComplete="username" value={admin.email} readOnly hidden />
          <FormRow label="Actual" htmlFor="cur">
            <input
              id="cur"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={inputClass}
            />
          </FormRow>
          <FormRow label="Nueva" htmlFor="new">
            <input
              id="new"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className={inputClass}
            />
          </FormRow>
        </GroupedSection>
        <button
          disabled={!current || next.length < 10 || change.isPending}
          className={`${buttonPrimary} mb-10`}
        >
          Cambiar contraseña
        </button>
      </form>
      <button
        onClick={async () => {
          await logoutFn();
          await router.navigate({ to: "/admin/login" });
        }}
        className={buttonDestructive}
      >
        <LogOut className="h-4 w-4" /> Cerrar sesión
      </button>
    </>
  );
}
