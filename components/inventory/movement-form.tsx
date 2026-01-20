"use client";

import { useEffect } from "react";
import { useFormState } from "react-dom";
import { toast } from "sonner";
import { recordInventoryMovementAction } from "@/app/inventory/actions";

const initialState = { success: false };

interface MovementFormProps {
  items: Array<{ id: string; name: string; sku: string }>;
}

export function InventoryMovementForm({ items }: MovementFormProps) {
  const [state, formAction] = useFormState(recordInventoryMovementAction, initialState);

  useEffect(() => {
    if (state?.success) {
      toast.success("Movimiento registrado y stock actualizado.");
    }
  }, [state]);

  return (
    <form action={formAction} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card md:grid-cols-2">
      <div className="md:col-span-2">
        <h3 className="text-lg font-semibold text-slate-900">Registrar movimiento</h3>
        <p className="text-sm text-slate-500">
          Toda salida o ajuste queda vinculado a una orden y genera alertas antifraude automáticas.
        </p>
      </div>
      <label className="flex flex-col gap-2 text-sm md:col-span-2">
        <span className="font-medium text-slate-700">Artículo</span>
        <select
          name="itemId"
          required
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          <option value="">Selecciona artículo</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · {item.sku}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Cantidad</span>
        <input
          name="quantity"
          type="number"
          required
          min={0}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Tipo de movimiento</span>
        <select
          name="type"
          required
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          <option value="RESTOCK">Entrada (Restock)</option>
          <option value="CONSUME">Salida (Consumo)</option>
          <option value="ADJUSTMENT">Ajuste</option>
        </select>
      </label>
      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Orden relacionada</span>
        <input
          name="orderCode"
          placeholder="ORD-0001"
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>
      <label className="md:col-span-2 flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Nota / evidencia</span>
        <textarea
          name="note"
          rows={2}
          placeholder="URL a fotografía de salida, sello de seguridad, evidencia de ajuste"
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>
      <div className="md:col-span-2">
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Guardar movimiento
        </button>
        <p className="mt-2 text-xs text-slate-400">
          Para ajustes registra la existencia física real. El sistema ajustará existencias, notificará al dueño si se
          cruza el mínimo y registrará auditoría.
        </p>
      </div>
    </form>
  );
}
