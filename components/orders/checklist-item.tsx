"use client";

import { useFormState } from "react-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { completeChecklistItemAction } from "@/app/orders/actions";

const initialState = { success: false };

interface ChecklistItemProps {
  id: string;
  label: string;
  isCompleted: boolean;
  isRequired: boolean;
  notes?: string | null;
  evidenceUrl?: string | null;
  orderId: string;
}

export function ChecklistItemControl(props: ChecklistItemProps) {
  const [state, formAction] = useFormState(completeChecklistItemAction, initialState);

  useEffect(() => {
    if (state?.success) {
      toast.success("Checklist actualizado. Auditoría recibe evidencia en automático.");
    }
  }, [state]);

  if (props.isCompleted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
        <div className="font-semibold">
          {props.label} {props.isRequired ? "(obligatorio)" : "(opcional)"}
        </div>
        <p className="mt-2 text-xs text-emerald-800">Completado y registrado. Notas: {props.notes ?? "N/A"}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-amber-200 bg-white p-4 text-sm shadow-sm">
      <input type="hidden" name="itemId" value={props.id} />
      <div className="flex items-center justify-between">
        <p className="font-semibold text-slate-800">
          {props.label} {props.isRequired ? "(obligatorio)" : "(opcional)"}
        </p>
        <span className="inline-flex h-3 w-3 rounded-full bg-amber-500" aria-hidden />
      </div>
      <textarea
        name="notes"
        rows={2}
        placeholder="Notas / evidencia textualmente descrita."
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      <input
        name="evidenceUrl"
        type="url"
        placeholder="URL a fotos o reporte de evidencia (Drive, interno, etc.)"
        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      <button
        type="submit"
        className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        Marcar como completado
      </button>
      <p className="text-xs text-slate-400">
        Al guardar, queda evidencia en bitácora y se desbloquean pasos siguientes del proceso.
      </p>
    </form>
  );
}
