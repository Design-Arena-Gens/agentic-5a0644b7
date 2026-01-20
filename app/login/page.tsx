import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentSession } from "@/lib/auth";
import LoginForm from "@/components/login-form";

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative hidden h-full flex-col bg-brand-900 p-10 text-white lg:flex">
          <div className="relative z-10 flex flex-1 flex-col">
            <span className="inline-flex w-fit rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              Manual Forzado
            </span>
            <h1 className="mt-6 text-3xl font-bold leading-tight">
              Disciplina operativa y trazabilidad en cada reparación
            </h1>
            <p className="mt-4 text-sm text-slate-100">
              Obliga a tu equipo a seguir procesos blindados, registra cada acción con quién, cuándo y
              por qué; detecta fraudes internos y evita demandas con contratos inteligentes listos para
              firma.
            </p>
            <ul className="mt-8 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold">
                  1
                </span>
                <span>
                  Control de ingreso con checklist fotográfico, declaración legal y bloqueo de accesos si
                  falta documentación.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold">
                  2
                </span>
                <span>
                  Módulo antifraude: alertas inmediatas cuando inventario o tiempos no cuadran con la
                  orden asignada.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold">
                  3
                </span>
                <span>
                  Plantillas listas para WhatsApp y contratos con firmas físicas o digitales en PDF,
                  sin pagar APIs externas.
                </span>
              </li>
            </ul>
          </div>
          <div className="relative">
            <Image
              src="https://images.unsplash.com/photo-1512495964232-0965874aa1b5?auto=format&fit=crop&w=900&q=80"
              alt="Taller de reparación profesional"
              width={900}
              height={600}
              className="absolute inset-0 h-full w-full rounded-2xl object-cover opacity-10"
            />
          </div>
        </div>
        <div className="flex flex-col gap-6 p-10">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Acceso al sistema</h2>
            <p className="mt-2 text-sm text-slate-500">
              Ingresa con tu correo corporativo. Toda actividad queda registrada y auditada.
            </p>
          </div>
          <LoginForm />
          <div className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
            <p className="font-medium text-slate-700">Protocolos críticos:</p>
            <ul className="mt-3 space-y-2">
              <li>• Códigos de empleado únicos. No compartas accesos.</li>
              <li>• Se registra IP, geolocalización y dispositivo por sesión.</li>
              <li>• Intentos fallidos repetidos se reportan al dueño en tiempo real.</li>
            </ul>
          </div>
          <div className="text-xs text-slate-400">
            ¿Problemas de acceso? Contacta al dueño o auditoría interna. Cada restablecimiento requiere
            evidencia documentada.
          </div>
          <Link href="/docs/manuales/empleados" className="text-sm font-semibold text-brand-700 underline">
            Revisar manual de operación antes de iniciar turno →
          </Link>
        </div>
      </div>
    </main>
  );
}
