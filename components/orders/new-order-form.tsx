"use client";

import { useEffect } from "react";
import { useFormState } from "react-dom";
import { toast } from "sonner";
import { createOrderAction } from "@/app/orders/actions";

const initialState = { success: false as boolean, code: "" };

interface Technician {
  id: string;
  name: string;
}

interface NewOrderFormProps {
  technicians: Technician[];
}

export function NewOrderForm({ technicians }: NewOrderFormProps) {
  const [state, dispatch] = useFormState(createOrderAction, initialState);

  useEffect(() => {
    if (state?.success) {
      toast.success(`Orden ${state.code} creada. Contrato y checklist listos.`);
    }
  }, [state]);

  return (
    <form action={dispatch} className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-slate-900">Datos del cliente</h3>
        <p className="text-sm text-slate-500">Identidad, contacto y blindaje legal al ingresar el equipo.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nombre completo" name="customerName" required autoComplete="name" />
        <Field label="Teléfono" name="customerPhone" required autoComplete="tel" />
        <Field label="Correo electrónico" name="customerEmail" type="email" autoComplete="email" />
        <Field label="Documento de identidad" name="documentId" placeholder="INE / Pasaporte / Otro" />
        <Field label="Tipo de documento" name="documentType" />
        <Textarea label="Observaciones del cliente" name="customerNotes" rows={2} />
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-slate-900">Equipo recibido</h3>
        <p className="text-sm text-slate-500">
          Cada campo ayuda a detectar intentos de fraude y acelerar diagnóstico técnico.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Marca" name="brand" required />
        <Field label="Modelo" name="model" required />
        <Field label="IMEI" name="imei" />
        <Field label="Número de serie" name="serialNumber" />
        <Field label="Color" name="color" />
        <Field label="Almacenamiento" name="storage" placeholder="128 GB, 256 GB, etc." />
      </div>
      <Textarea
        label="Descripción del problema"
        name="issueDescription"
        required
        helper="Sé específico. Registrar daños visibles y reclamos del cliente evita demandas."
      />
      <Textarea
        label="Hallazgos en recepción"
        name="intakeFindings"
        helper="Evidencia visual, accesorios entregados, condiciones iniciales."
        rows={3}
      />

      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-slate-900">Control operativo</h3>
        <p className="text-sm text-slate-500">Promesas, asignación de técnico y condiciones legales.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Promesa de entrega</label>
          <input
            type="datetime-local"
            name="promisedDate"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Prioridad</label>
          <select
            name="priority"
            required
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="NORMAL">Normal</option>
            <option value="HIGH">Alta</option>
            <option value="CRITICAL">Crítica</option>
            <option value="LOW">Baja</option>
          </select>
        </div>
        <Field label="Cotización estimada (MXN)" name="quotedAmount" type="number" step="0.01" />
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Garantía (días)</label>
          <input
            name="warrantyDays"
            type="number"
            defaultValue={90}
            min={0}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Asignar técnico</label>
          <select
            name="technicianId"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          >
            <option value="">— Sin asignar —</option>
            {technicians.map((tech) => (
              <option key={tech.id} value={tech.id}>
                {tech.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <input type="checkbox" name="requiresSignature" defaultChecked />
          Exigir firma física o digital antes de manipular el equipo
        </label>
      </div>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        Registrar orden y generar contrato
      </button>
      <p className="text-xs text-slate-400">
        El sistema generará checklist obligatorio, contrato en PDF, bitácora de auditoría y plantilla de WhatsApp al
        cliente. Si detecta omisiones, bloqueará la entrega automáticamente.
      </p>
    </form>
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helper?: string;
}

function Field({ label, helper, ...props }: FieldProps) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <input
        {...props}
        className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      {helper && <span className="text-xs text-slate-400">{helper}</span>}
    </label>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helper?: string;
}

function Textarea({ label, helper, ...props }: TextareaProps) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <textarea
        {...props}
        className="min-h-[120px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
      {helper && <span className="text-xs text-slate-400">{helper}</span>}
    </label>
  );
}
