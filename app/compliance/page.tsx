import { prisma } from "@/lib/prismadb";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layouts/app-shell";

export default async function CompliancePage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }
  const [orders, alerts, audits] = await Promise.all([
    prisma.repairOrder.findMany({
      where: {
        checklistItems: { some: { isRequired: true, isCompleted: false } }
      },
      include: {
        customer: true,
        assignedUser: true,
        checklistItems: true
      }
    }),
    prisma.alert.findMany({
      where: { type: { in: ["LEGAL_FLAG", "SECURITY"] }, status: { in: ["OPEN", "ACKNOWLEDGED"] } },
      include: {
        order: { select: { code: true, customer: { select: { fullName: true } } } }
      },
      orderBy: { detectedAt: "desc" }
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        user: { select: { name: true } },
        order: { select: { code: true } }
      }
    })
  ]);

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-6xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Cumplimiento y auditoría</h1>
        <p className="text-sm text-slate-500">
          Revisa brechas legales, checklist pendientes y bitácoras. Todo queda listo para auditorías externas o
          investigaciones internas.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Órdenes con checklist incompleto</h2>
            <Badge intent={orders.length ? "warning" : "success"}>{orders.length}</Badge>
          </div>
          <ul className="space-y-3 text-sm">
            {orders.map((order) => (
              <li key={order.id} className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <p className="font-semibold text-amber-800">{order.code}</p>
                <p className="text-xs text-amber-700">
                  Cliente: {order.customer.fullName} · Técnico: {order.assignedUser?.name ?? "Sin asignar"}
                </p>
                <p className="mt-2 text-xs text-amber-700">
                  Pendientes:{" "}
                  {order.checklistItems
                    .filter((item) => item.isRequired && !item.isCompleted)
                    .map((item) => item.label)
                    .join(", ")}
                </p>
              </li>
            ))}
            {!orders.length && (
              <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Checklist al día. Continúa exigiendo evidencia antes de liberar equipos.
              </li>
            )}
          </ul>
        </Card>
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Alertas legales y seguridad</h2>
            <Badge intent={alerts.length ? "danger" : "success"}>{alerts.length}</Badge>
          </div>
          <ul className="space-y-3 text-sm">
            {alerts.map((alert) => (
              <li key={alert.id} className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                <p className="text-xs font-semibold uppercase text-rose-600">
                  {alert.type} · {alert.severity}
                </p>
                <p className="mt-1 font-semibold text-slate-800">{alert.message}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Orden {alert.order?.code ?? "N/A"} · Cliente {alert.order?.customer?.fullName ?? "N/A"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Detectada {formatDistanceToNow(alert.detectedAt, { addSuffix: true, locale: es })}
                </p>
              </li>
            ))}
            {!alerts.length && (
              <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Sin alertas. El área legal recibe notificación automática cuando se detecte alguna.
              </li>
            )}
          </ul>
        </Card>
      </section>

      <section>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Bitácora de auditoría</h2>
            <Badge intent="info">{audits.length} registros</Badge>
          </div>
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-white text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Fecha</th>
                <th className="px-6 py-3 text-left">Acción</th>
                <th className="px-6 py-3 text-left">Responsable</th>
                <th className="px-6 py-3 text-left">Orden</th>
                <th className="px-6 py-3 text-left">Detalles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {audits.map((log) => (
                <tr key={log.id}>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {formatDistanceToNow(log.createdAt, { addSuffix: true, locale: es })}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800">{log.action}</td>
                  <td className="px-6 py-4 text-slate-600">{log.user?.name ?? "Sistema"}</td>
                  <td className="px-6 py-4 text-slate-600">{log.order?.code ?? "N/A"}</td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    <pre className="whitespace-pre-wrap">{JSON.stringify(log.current, null, 2)}</pre>
                  </td>
                </tr>
              ))}
              {!audits.length && (
                <tr>
                  <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={5}>
                    Sin registros. Cada acción relevante quedará aquí con sello de tiempo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      </section>
      </main>
    </AppShell>
  );
}
