import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/** Confirmation for destructive actions. Cancel is the default (focused) choice. */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="admin max-w-sm rounded-2xl border-0 bg-a-elevated text-center text-a-label">
        <AlertDialogHeader className="sm:text-center">
          <AlertDialogTitle className="text-[17px] font-semibold">{title}</AlertDialogTitle>
          {description && <AlertDialogDescription className="text-[13px] text-a-secondary">{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter className="grid grid-cols-2 gap-2 sm:space-x-0">
          <AlertDialogCancel autoFocus className="min-h-11 rounded-xl border-0 bg-a-fill text-[15px] font-semibold text-a-label hover:bg-a-fill">
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="min-h-11 rounded-xl bg-a-red text-[15px] font-semibold text-white hover:bg-a-red/90">
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
