"use client";

import { useFormState } from "react-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { resolveAlertAction, assignAlertAction } from "@/app/alerts/actions";

const resolveInitial = { success: false };
const assignInitial = { success: false };

interface AlertCardProps {
  alert: {
    id: string;
    type: string;
    severity: string;
    status: string;
    message: string;
    detectedAt: string;
    orderCode?: string | null;
    customerName?: string | null;
    assignedToId?: string | null;
  };
  staff: Array<{ id: string; name: string }>;
}

export function AlertCard({ alert, staff }: AlertCardProps) {
  const [resolveState, resolveAction] = useFormState(resolveAlertAction, resolveInitial);
  const [assignState, assignAction] = useFormState(assignAlertAction, assignInitial);

  useEffect(() => {
    if (resolveState?.success) {
      toast.success("Alerta resuelta. Se registró en auditoría.");
    }
  }, [resolveState]);

  useEffect(() => {
    if (assignState?.success) {
      toast.success("Alerta asignada al responsable seleccionado.");
    }
  }, [assignState]);

  const severityIntent = alert.severity === "CRITICAL" ? "danger" : alert.severity === "HIGH" ? "warning" : "info";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">{alert.type}</p>
          <p className="text-sm text-slate-500">Orden: {alert.orderCode ?? "N/A"}</p>
          <p className="text-xs text-slate-400">Cliente: {alert.customerName ?? "N/A"}</p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            severityIntent === "danger"
              ? "bg-rose-100 text-rose-700 border border-rose-200"
              : severityIntent === "warning"
              ? "bg-amber-100 text-amber-700 border border-amber-200"
              : "bg-slate-100 text-slate-700 border border-slate-200"
          }`}
        >
          {alert.severity}
        </span>
      </div>

      <p className="mt-4 text-sm text-slate-600">{alert.message}</p>
      <p className="mt-2 text-xs text-slate-400">Detectada: {alert.detectedAt}</p>

      <form action={assignAction} className="mt-6 flex flex-col gap-3 text-sm">
        <input type="hidden" name="alertId" value={alert.id} />
        <label className="flex items-center justify-between gap-3">
          <span className="font-medium text-slate-700">Asignar a</span>
          <select
            name="userId"
            defaultValue={alert.assignedToId ?? ""}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="">Dueño / Auditor</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-slate-700"
        >
          Actualizar responsable
        </button>
      </form>

      <form action={resolveAction} className="mt-6 space-y-3 text-sm">
        <input type="hidden" name="alertId" value={alert.id} />
        <label className="flex flex-col gap-2">
          <span className="font-medium text-slate-700">Nota de resolución (registro legal)</span>
          <textarea
            name="resolutionNote"
            rows={3}
            required
            placeholder="Explica las acciones tomadas, evidencia recolectada y responsables."
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-emerald-700"
        >
          Cerrar alerta
        </button>
      </form>
    </div>
  );
}
