import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getCurrentSession();

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <div className="rounded-3xl bg-white/70 p-10 shadow-card backdrop-blur-sm">
        <h1 className="text-4xl font-bold text-slate-900">SeguraCel Control Total</h1>
        <p className="mt-4 text-lg text-slate-600">
          Sistema blindado para eliminar puntos ciegos, automatizar controles y proteger cada etapa de
          tu taller de reparación de celulares.
        </p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white transition hover:bg-brand-700"
          >
            Iniciar sesión
          </Link>
          <Link
            href="/docs/vision"
            className="inline-flex items-center justify-center rounded-xl border border-brand-200 bg-white px-6 py-3 font-semibold text-brand-700 transition hover:border-brand-300 hover:text-brand-800"
          >
            Ver alcance del sistema
          </Link>
        </div>
      </div>
      <section className="grid gap-6 sm:grid-cols-2">
        {[
          {
            title: "Control legal y operativo",
            body:
              "Contratos, firmas físicas y digitales, y bitácoras a prueba de auditorías. Evita que clientes o empleados aprovechen vacíos de proceso."
          },
          {
            title: "Supervisión en tiempo real",
            body:
              "Alertas automáticas cuando un técnico se atrasa, hay inventario fantasma o un cliente no recibe seguimiento a tiempo."
          },
          {
            title: "Inventario sin pérdidas",
            body:
              "Registra entradas y salidas con evidencias ligadas a órdenes. Algoritmos detectan diferencias entre físico y sistema."
          },
          {
            title: "Comunicación disciplinada",
            body:
              "Plantillas de WhatsApp y calendario controlado. El sistema exige confirmaciones y notifica al dueño cuando falta seguimiento."
          }
        ].map((card) => (
          <article key={card.title} className="rounded-2xl bg-white p-6 text-left shadow-card">
            <h2 className="text-xl font-semibold text-slate-900">{card.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{card.body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
