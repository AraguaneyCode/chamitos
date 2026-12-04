import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { TextField } from "@/components/admin/fields";
import { formatShortDate } from "@/components/admin/format";
import {
  buttonPlain,
  buttonPrimary,
  FormRow,
  GroupedSection,
  inputClass,
  PageHeader,
  Toggle,
} from "@/components/admin/Grouped";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createAdminFn, listAdminsFn, setAdminActiveFn } from "@/server/fns/admin-settings";
import { adminInputSchema } from "@/shared/product";

export const Route = createFileRoute("/admin/_authed/ajustes/usuarios")({
  beforeLoad: ({ context }) => {
    if (!context.admin.isOwner) throw redirect({ to: "/admin/ajustes" });
  },
  component: Users,
});

const KEY = ["admin", "users"] as const;

function Users() {
  const qc = useQueryClient();
  const { admin } = Route.useRouteContext();
  const { data } = useQuery({ queryKey: KEY, queryFn: () => listAdminsFn() });
  const [adding, setAdding] = useState(false);
  const toggle = useMutation({
    mutationFn: (v: { id: number; active: boolean }) => setAdminActiveFn({ data: v }),
    onSuccess: (_, v) => {
      void qc.invalidateQueries({ queryKey: KEY });
      toast.success(v.active ? "Acceso activado" : "Acceso desactivado; se cerraron sus sesiones");
    },
  });
  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle="Personas que pueden entrar a la administración."
        actions={
          <button onClick={() => setAdding(true)} className={buttonPrimary}>
            <Plus className="h-4 w-4" /> Agregar
          </button>
        }
      />
      <GroupedSection footer="Todos los usuarios pueden gestionar pedidos, productos y contenido. Solo la dueña o el dueño gestiona usuarios.">
        {data?.map((u) => (
          <div key={u.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px]">
                {u.name}{" "}
                {u.isOwner && <span className="text-[13px] text-a-secondary">· Dueña/o</span>}
              </p>
              <p className="truncate text-[13px] text-a-secondary">
                {u.email}
                {u.lastLoginAt && ` · último acceso ${formatShortDate(u.lastLoginAt)}`}
              </p>
            </div>
            {u.id !== admin.id && (
              <Toggle
                checked={u.active}
                onChange={(v) => toggle.mutate({ id: u.id, active: v })}
                label={`Acceso de ${u.name}`}
              />
            )}
          </div>
        ))}
      </GroupedSection>
      {adding && <AddAdmin onClose={() => setAdding(false)} />}
    </>
  );
}

function AddAdmin({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ email: "", name: "", password: "" });
  const parsed = adminInputSchema.safeParse(form);
  const create = useMutation({
    mutationFn: () => createAdminFn({ data: form }),
    onSuccess: (r) => {
      if (!r.ok) return void toast.error("Ya existe un usuario con ese correo");
      void qc.invalidateQueries({ queryKey: KEY });
      toast.success("Usuario creado. Compártele su contraseña por un medio seguro.");
      onClose();
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin max-w-md rounded-2xl border-0 bg-a-bg text-a-label">
        <DialogHeader>
          <DialogTitle className="text-[17px]">Nuevo usuario</DialogTitle>
          <DialogDescription className="text-[13px] text-a-secondary">
            Podrá cambiar su contraseña en «Mi cuenta».
          </DialogDescription>
        </DialogHeader>
        <GroupedSection className="mb-0">
          <TextField
            label="Nombre"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
          />
          <TextField
            label="Correo"
            value={form.email}
            onChange={(v) => setForm({ ...form, email: v })}
          />
          <FormRow label="Contraseña" htmlFor="np" hint="Mínimo 10 caracteres.">
            <input
              id="np"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={inputClass}
            />
          </FormRow>
        </GroupedSection>
        <DialogFooter className="flex-row justify-end gap-2">
          <button onClick={onClose} className={buttonPlain}>
            Cancelar
          </button>
          <button
            onClick={() => create.mutate()}
            disabled={!parsed.success || create.isPending}
            className={buttonPrimary}
          >
            Crear
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
