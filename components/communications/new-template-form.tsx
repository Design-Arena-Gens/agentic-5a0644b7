"use client";

import { useFormState } from "react-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { createTemplateAction, toggleTemplateAction } from "@/app/communications/actions";

const templateInitial = { success: false };

export function NewTemplateForm() {
  const [state, formAction] = useFormState(createTemplateAction, templateInitial);

  useEffect(() => {
    if (state?.success) {
      toast.success("Plantilla creada. Úsala para comunicaciones disciplinadas.");
    }
  }, [state]);

  return (
    <form action={formAction} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card md:grid-cols-2">
      <div className="md:col-span-2">
        <h3 className="text-lg font-semibold text-slate-900">Nueva plantilla</h3>
        <p className="text-sm text-slate-500">
          Define guiones para WhatsApp, SMS o correo. El sistema exige usarlos para evitar omisiones legales.
        </p>
      </div>
      <Field label="Nombre" name="name" required />
      <div className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Canal</span>
        <select
          name="channel"
          required
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          <option value="WHATSAPP">WhatsApp</option>
          <option value="SMS">SMS</option>
          <option value="EMAIL">Correo</option>
          <option value="IN_APP">Aviso interno</option>
        </select>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Disparador</span>
        <select
          name="trigger"
          required
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        >
          <option value="ORDER_CREATED">Ingreso de orden</option>
          <option value="ESTIMATE_READY">Cotización lista</option>
          <option value="NEEDS_APPROVAL">Se requiere aprobación</option>
          <option value="READY_FOR_PICKUP">Listo para entrega</option>
          <option value="IDLE_ALERT">Sin movimiento</option>
          <option value="FOLLOW_UP">Seguimiento</option>
          <option value="CUSTOM">Personalizado</option>
        </select>
      </div>
      <Field label="Idioma" name="language" placeholder="es, en, etc." defaultValue="es" />
      <Field label="Variables (separadas por coma)" name="variables" placeholder="cliente, orden, total" />
      <label className="md:col-span-2 flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-700">Mensaje</span>
        <textarea
          name="body"
          rows={5}
          required
          placeholder="Hola {{cliente}}, tu orden {{orden}} avanza al estado ..."
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </label>
      <div className="md:col-span-2">
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Guardar plantilla
        </button>
        <p className="mt-2 text-xs text-slate-400">
          Al guardar se comparte con todo el personal y queda disponible para los mensajes controlados.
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

interface TemplateListProps {
  templates: Array<{
    id: string;
    name: string;
    channel: string;
    trigger: string;
    body: string;
    variables: string[];
    active: boolean;
    language: string;
  }>;
}

export function TemplateList({ templates }: TemplateListProps) {
  return (
    <div className="space-y-4">
      {templates.map((template) => (
        <TemplateCard key={template.id} template={template} />
      ))}
      {!templates.length && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Aún no se han creado plantillas. Carga las principales para automatizar mensajes y evitar omisiones.
        </div>
      )}
    </div>
  );
}

function TemplateCard({ template }: { template: TemplateListProps["templates"][number] }) {
  const [state, formAction] = useFormState(toggleTemplateAction, { success: false });

  useEffect(() => {
    if (state?.success) {
      toast.success("Estado de plantilla actualizado.");
    }
  }, [state]);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">{template.name}</p>
          <p className="text-xs text-slate-500">
            {template.channel} · trigger {template.trigger} · idioma {template.language}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
            template.active
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-100 text-slate-600"
          }`}
        >
          {template.active ? "Activa" : "Inactiva"}
        </span>
      </div>
      <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs text-slate-600">{template.body}</pre>
      {template.variables.length > 0 && (
        <p className="text-xs text-slate-400">Variables: {template.variables.map((v) => `{{${v}}}`).join(", ")}</p>
      )}
      <form action={formAction} className="flex items-center justify-between text-xs">
        <input type="hidden" name="templateId" value={template.id} />
        <input type="hidden" name="active" value={(!template.active).toString()} />
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 font-semibold text-brand-700 transition hover:bg-brand-100"
        >
          {template.active ? "Desactivar" : "Activar"}
        </button>
      </form>
    </div>
  );
}
