"use client";

import { useFormState } from "react-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { updateOrderStatusAction } from "@/app/orders/actions";

const initialState = { success: false };

const statuses = [
  { value: "INTAKE", label: "Recepción" },
  { value: "DIAGNOSIS", label: "Diagnóstico" },
  { value: "WAITING_PARTS", label: "Esperando piezas" },
  { value: "IN_REPAIR", label: "En reparación" },
  { value: "QA", label: "Control de calidad" },
  { value: "READY_FOR_PICKUP", label: "Listo para entregar" },
  { value: "DELIVERED", label: "Entregado" },
  { value: "CANCELLED", label: "Cancelado" },
  { value: "ESCALATED", label: "Escalado" }
];

interface StatusManagerProps {
  orderId: string;
  currentStatus: string;
  finalAmount?: number | null;
  partsCost?: number | null;
  laborHoursActual?: number | null;
}

export function StatusManager({
  orderId,
  currentStatus,
  finalAmount,
  partsCost,
  laborHoursActual
}: StatusManagerProps) {
  const [state, formAction] = useFormState(updateOrderStatusAction, initialState);

  useEffect(() => {
    if (state?.success) {
      toast.success("Estado actualizado, auditoría y alertas sincronizadas.");
    }
  }, [state]);

  return (
    <form action={formAction} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <p className="text-sm font-semibold text-slate-700">Cambiar estado</p>
        <p className="text-xs text-slate-500">
          Cada cambio registra responsable, IP, y detona plantillas automáticas si se requiere.
        </p>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <select
          name="status"
          defaultValue={currentStatus}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
        <input
          name="hours"
          type="number"
          step="0.25"
          placeholder="Horas reales invertidas"
          defaultValue={laborHoursActual ?? undefined}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
        <input
          name="partsCost"
          type="number"
          step="0.01"
          placeholder="Costo real de partes"
          defaultValue={partsCost ?? undefined}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
        <input
          name="finalAmount"
          type="number"
          step="0.01"
          placeholder="Monto final al cliente"
          defaultValue={finalAmount ?? undefined}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>
      <textarea
        name="note"
        rows={3}
        placeholder="Notas de control interno. Se comparte con auditoría y dueños."
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      <button
        type="submit"
        className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        Registrar cambio
      </button>
    </form>
  );
}
