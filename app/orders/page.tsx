import { prisma } from "@/lib/prismadb";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow, format } from "date-fns";
import { es } from "date-fns/locale";
import { NewOrderForm } from "@/components/orders/new-order-form";
import Link from "next/link";
import { AppShell } from "@/components/layouts/app-shell";

const statusIntent: Record<string, "info" | "warning" | "success" | "danger"> = {
  INTAKE: "info",
  DIAGNOSIS: "info",
  WAITING_PARTS: "warning",
  IN_REPAIR: "info",
  QA: "warning",
  READY_FOR_PICKUP: "success",
  DELIVERED: "success",
  CANCELLED: "danger",
  ESCALATED: "danger"
};

export default async function OrdersPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }

  const [orders, technicians] = await Promise.all([
    prisma.repairOrder.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        assignedUser: true,
        device: true,
        checklistItems: true,
        alerts: {
          where: { status: { in: ["OPEN", "ACKNOWLEDGED"] } },
          orderBy: { detectedAt: "desc" }
        },
        timeline: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    }),
    prisma.user.findMany({
      where: { role: { in: ["TECHNICIAN", "QA"] }, status: "ACTIVE" },
      select: { id: true, name: true }
    })
  ]);

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-7xl space-y-10 px-6 py-10">
      <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold text-slate-900">Control de órdenes</h1>
          <p className="text-sm text-slate-500">
            Registro forzado, contratos en segundos, checklist obligatorio y alertas antifraude ligadas a cada equipo.
          </p>
        </div>
        <Card className="space-y-2 border-brand-200 bg-white/70">
          <p className="text-sm font-semibold text-slate-700">Protocolos automáticos</p>
          <ul className="text-xs text-slate-500">
            <li>• Generación de contrato listo para firma física o digital (PDF descargable).</li>
            <li>• Checklist con evidencias fotográficas obligatorias según rol.</li>
            <li>• Registro de auditoría y alertas cuando falta seguimiento.</li>
          </ul>
        </Card>
      </section>

      <NewOrderForm technicians={technicians} />

      <section className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Órdenes recientes</h2>
            <p className="text-sm text-slate-500">Traza cada paso con timeline y checklist. Nada se queda sin registrar.</p>
          </div>
          <Badge intent="info">{orders.length} activas / históricas</Badge>
        </header>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Orden</th>
                <th className="px-6 py-3 text-left">Cliente</th>
                <th className="px-6 py-3 text-left">Equipo</th>
                <th className="px-6 py-3 text-left">Estado</th>
                <th className="px-6 py-3 text-left">Técnico</th>
                <th className="px-6 py-3 text-left">Promesa</th>
                <th className="px-6 py-3 text-left">Checklist</th>
                <th className="px-6 py-3 text-left">Alertas</th>
                <th className="px-6 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => {
                const requiredChecklist = order.checklistItems.filter((item) => item.isRequired);
                const completedChecklist = requiredChecklist.filter((item) => item.isCompleted);
                const lastEvent = order.timeline[0];
                return (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      <div>{order.code}</div>
                      <div className="text-xs text-slate-400">
                        Ult. movimiento{" "}
                        {lastEvent
                          ? formatDistanceToNow(lastEvent.createdAt, { addSuffix: true, locale: es })
                          : "Sin registro"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{order.customer.fullName}</div>
                      <div className="text-xs text-slate-400">{order.customer.phone}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {order.device?.brand} {order.device?.model}
                    </td>
                    <td className="px-6 py-4">
                      <Badge intent={statusIntent[order.status] ?? "info"}>{order.status}</Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{order.assignedUser?.name ?? "Sin asignar"}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {order.promisedDate ? format(order.promisedDate, "PPp", { locale: es }) : "No definida"}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {completedChecklist.length}/{requiredChecklist.length} obligatorios
                    </td>
                    <td className="px-6 py-4">
                      {order.alerts.length ? (
                        <Badge intent="danger">{order.alerts.length} abiertas</Badge>
                      ) : (
                        <span className="text-xs text-emerald-500">Sin alertas</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/orders/${order.id}`}
                        className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                      >
                        Abrir →
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!orders.length && (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-sm text-slate-500">
                    Aún no hay órdenes registradas. Usa el formulario superior para crear la primera y generar el contrato.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      </main>
    </AppShell>
  );
}
