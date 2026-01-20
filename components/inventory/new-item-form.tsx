"use client";

import { useFormState } from "react-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { createInventoryItemAction } from "@/app/inventory/actions";

const initialState = { success: false };

export function NewInventoryItemForm() {
  const [state, formAction] = useFormState(createInventoryItemAction, initialState);

  useEffect(() => {
    if (state?.success) {
      toast.success("Artículo agregado. Ejecuta auditoría física para validar existencias.");
    }
  }, [state]);

  return (
    <form action={formAction} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card md:grid-cols-2">
      <div className="md:col-span-2">
        <h3 className="text-lg font-semibold text-slate-900">Alta de refacción / consumible</h3>
        <p className="text-sm text-slate-500">
          Todos los insumos deben registrarse para bloquear inventario fantasma y controlar salidas.
        </p>
      </div>
      <Field label="Nombre del artículo" name="name" required />
      <Field label="SKU" name="sku" required placeholder="Formato sugerido: CATEGORIA-MARCA-MODELO" />
      <Field label="Categoría" name="category" />
      <Field label="Ubicación física" name="location" placeholder="Bodega / Estante / Locker" />
      <Field label="Nivel mínimo" name="minLevel" type="number" defaultValue={1} min={0} />
      <Field label="Costo unitario (MXN)" name="unitCost" type="number" step="0.01" />
      <div className="md:col-span-2">
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Registrar artículo
        </button>
        <p className="mt-2 text-xs text-slate-400">
          El sistema generará un código interno, activará alertas de stock y guardará un registro en la bitácora.
        </p>
      </div>
    </form>
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

function Field({ label, ...props }: FieldProps) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <input
        {...props}
        className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
    </label>
  );
}
