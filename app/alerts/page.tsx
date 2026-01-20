import { prisma } from "@/lib/prismadb";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { AlertCard } from "@/components/alerts/alert-card";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layouts/app-shell";

export default async function AlertsPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }
  const [alerts, staff] = await Promise.all([
    prisma.alert.findMany({
      orderBy: { detectedAt: "desc" },
      include: {
        order: { select: { code: true, customer: { select: { fullName: true } } } }
      }
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true }
    })
  ]);

  const openAlerts = alerts.filter((alert) => alert.status !== "RESOLVED");

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-6xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Centro de alertas</h1>
        <p className="text-sm text-slate-500">
          El sistema escanea inventario, tiempos, comunicación y contratos para detectar riesgos. Actúa antes de que
          escale.
        </p>
        <Badge intent={openAlerts.length ? "danger" : "success"}>
          {openAlerts.length ? `${openAlerts.length} alertas activas` : "Sin alertas abiertas"}
        </Badge>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-4">
          {alerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={{
                id: alert.id,
                type: alert.type,
                severity: alert.severity,
                status: alert.status,
                message: alert.message,
                detectedAt: formatDistanceToNow(alert.detectedAt, { addSuffix: true, locale: es }),
                orderCode: alert.order?.code,
                customerName: alert.order?.customer?.fullName,
                assignedToId: alert.assignedToId ?? undefined
              }}
              staff={staff}
            />
          ))}
          {!alerts.length && (
            <Card className="text-sm text-slate-500">
              Aún no se registran alertas. El motor antifraude se ejecuta cada 5 minutos y notificará al dueño ante
              cualquier anomalía.
            </Card>
          )}
        </div>
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Tipos de alertas monitoreadas</h2>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>• Sin actualización de estado en más de 12 horas.</li>
            <li>• Inventario consumido sin orden asociada o con cantidades anómalas.</li>
            <li>• Orden marcada como lista sin checklist QA completo.</li>
            <li>• Contratos sin firma o clientes con historial de controversias.</li>
            <li>• Intentos de login sospechosos o usuarios bloqueados.</li>
          </ul>
          <p className="text-xs text-slate-400">
            Todos los cierres quedan registrados con evidencia y responsable para cubrir auditorías internas o externas.
          </p>
        </Card>
      </section>
      </main>
    </AppShell>
  );
}
