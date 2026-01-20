import Link from "next/link";
import { AppShell } from "@/components/layouts/app-shell";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function VisionPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
        <h1 className="text-3xl font-bold text-slate-900">Visión operativa SeguraCel</h1>
        <p className="text-sm text-slate-600">
          La plataforma asegura procesos disciplinados, documentación legal impecable y supervisión en tiempo real.
          Cada módulo está diseñado para eliminar pérdidas, robos internos y reclamaciones.
        </p>
        <section className="grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-lg font-semibold text-slate-900">Blindaje legal</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Contratos generados automáticamente en PDF listos para firma.</li>
              <li>• Actas de entrega con checklist y firmas para evitar reclamaciones.</li>
              <li>
                • Bitácora completa para auditorías internas/externas (`/compliance` y `docs/manuales/admin.md`).
              </li>
            </ul>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-lg font-semibold text-slate-900">Control operativo</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Checklists obligatorios por rol (ver `docs/procesos/checklist-intake.md`).</li>
              <li>• Timeline auditable con responsables y sellos de tiempo.</li>
              <li>• Dashboard con alertas inmediatas cuando algo huele mal.</li>
            </ul>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-lg font-semibold text-slate-900">Finanzas transparentes</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Registro de costos reales de partes y horas de mano de obra.</li>
              <li>• Alertas por tiempos inflados o cotizaciones sin aprobación.</li>
              <li>• Reportes listos para exportar y compartir con contabilidad.</li>
            </ul>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-lg font-semibold text-slate-900">Comunicación disciplinada</h2>
            <p className="mt-3 text-sm text-slate-600">
              Plantillas configurables (`/communications`) para WhatsApp y SMS sin depender de APIs de pago. Cada
              contacto queda registrado para evidenciar seguimientos puntuales.
            </p>
          </article>
        </section>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">Recursos clave</h2>
          <ul className="mt-3 space-y-2 text-sm text-brand-700">
            <li>
              <Link href="/docs/manuales/empleados" className="underline">
                Manual operativo para empleados
              </Link>
            </li>
            <li>
              <Link href="/docs/manuales/admin" className="underline">
                Manual administrativo
              </Link>
            </li>
            <li>
              <Link href="https://github.com/Design-Arena-Gens/agentic-5a0644b7" className="underline">
                Repositorio para despliegues (GitHub)
              </Link>
            </li>
            <li>
              <span className="underline">
                Diagrama organizacional disponible en <code>docs/diagrama-organizacional.mmd</code>
              </span>
            </li>
          </ul>
        </div>
      </main>
    </AppShell>
  );
}
