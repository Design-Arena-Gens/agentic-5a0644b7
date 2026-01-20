import { redirect } from "next/navigation";
import { prisma } from "@/lib/prismadb";
import { getCurrentSession } from "@/lib/auth";
import { Card, StatCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow, format, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { AppShell } from "@/components/layouts/app-shell";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);
}

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }

  const now = new Date();
  const idleThreshold = new Date(now.getTime() - 12 * 60 * 60 * 1000);
  const legalHoldThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    activeOrders,
    delayedOrders,
    criticalAlertCount,
    inventoryItems,
    idleOrders,
    complianceOrders,
    monthlyOrders,
    deliveredOrders,
    alerts,
    pendingChecklist,
    communications,
    inventoryMovements
  ] = await Promise.all([
    prisma.repairOrder.count({
      where: {
        status: { in: ["INTAKE", "DIAGNOSIS", "WAITING_PARTS", "IN_REPAIR", "QA", "READY_FOR_PICKUP"] }
      }
    }),
    prisma.repairOrder.findMany({
      where: {
        promisedDate: { lt: now },
        status: { in: ["INTAKE", "DIAGNOSIS", "WAITING_PARTS", "IN_REPAIR"] }
      },
      include: {
        customer: true,
        assignedUser: true
      }
    }),
    prisma.alert.count({
      where: { severity: { in: ["HIGH", "CRITICAL"] }, status: { in: ["OPEN", "ACKNOWLEDGED"] } }
    }),
    prisma.inventoryItem.findMany(),
    prisma.repairOrder.findMany({
      where: {
        updatedAt: { lt: idleThreshold },
        status: { in: ["INTAKE", "DIAGNOSIS", "WAITING_PARTS", "IN_REPAIR"] }
      },
      include: {
        customer: true,
        assignedUser: true
      }
    }),
    prisma.repairOrder.findMany({
      where: {
        checklistItems: {
          some: {
            isRequired: true,
            isCompleted: false
          }
        }
      },
      include: {
        customer: true,
        assignedUser: true,
        checklistItems: true
      }
    }),
    prisma.repairOrder.findMany({
      where: { createdAt: { gte: startOfMonth(now) } },
      select: { id: true }
    }),
    prisma.repairOrder.findMany({
      where: { status: "DELIVERED", deliveredDate: { gte: startOfMonth(now) } },
      select: { id: true, finalAmount: true }
    }),
    prisma.alert.findMany({
      take: 8,
      orderBy: { detectedAt: "desc" },
      include: {
        order: { select: { code: true, customer: { select: { fullName: true } } } },
        assignedTo: { select: { name: true } }
      }
    }),
    prisma.repairChecklistItem.findMany({
      where: {
        isRequired: true,
        isCompleted: false,
        order: {
          status: { in: ["QA", "READY_FOR_PICKUP"] }
        }
      },
      include: {
        order: {
          select: {
            code: true,
            customer: { select: { fullName: true } },
            assignedUser: { select: { name: true } }
          }
        }
      },
      take: 6
    }),
    prisma.communicationLog.findMany({
      take: 8,
      orderBy: { sentAt: "desc" },
      include: {
        customer: { select: { fullName: true } },
        user: { select: { name: true } },
        order: { select: { code: true } }
      }
    }),
    prisma.inventoryTransaction.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        item: { select: { name: true, sku: true } },
        order: { select: { code: true } },
        user: { select: { name: true } }
      }
    })
  ]);

  const lowInventory = inventoryItems.filter((item) => item.quantity <= item.minLevel);

  const legalHoldCandidates = delayedOrders.filter(
    (order) => order.intakeDate < legalHoldThreshold || order.legalHold
  );

  const revenueDelivered = deliveredOrders.reduce((acc, order) => {
    const amount = order.finalAmount ? Number(order.finalAmount) : 0;
    return acc + amount;
  }, 0);

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-7xl space-y-8 px-6 py-10">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">Centro de mando</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Dashboard operacional blindado</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Todo queda registrado. Este panel muestra en segundos dónde se está rompiendo el proceso y
            qué equipo necesita intervención inmediata.
          </p>
        </div>
        <Card className="flex items-center gap-6 rounded-2xl border-brand-200 bg-white/70 shadow-lg">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-500">Último acceso</p>
            <p className="text-sm font-medium text-slate-900">
              {session.user.name} · {session.user.role}
            </p>
          </div>
          <Badge intent="info">Sistema auditable activo</Badge>
        </Card>
      </section>

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Órdenes en curso"
          value={activeOrders}
          description="Incluye diagnósticos, espera de refacciones, reparación y QA."
          trend={
            delayedOrders.length
              ? `${delayedOrders.length} con riesgo de incumplir promesa`
              : "Sin órdenes retrasadas"
          }
          intent={delayedOrders.length > 0 ? "danger" : "good"}
        />
        <StatCard
          title="Alertas críticas"
          value={criticalAlertCount}
          description="Fraude, legal, inventario o SLA comprometido."
          trend={
            criticalAlertCount > 0
              ? "Atiende de inmediato: el sistema envió notificación al dueño."
              : "Sin alertas de alto impacto"
          }
          intent={criticalAlertCount > 0 ? "danger" : "good"}
        />
        <StatCard
          title="Inventario en riesgo"
          value={lowInventory.length}
          description="SKUs en nivel mínimo o faltantes físicos detectados."
          trend={lowInventory.length > 0 ? "Revisar bóveda y registrar auditoría." : "Stock controlado"}
          intent={lowInventory.length > 0 ? "danger" : "good"}
        />
        <StatCard
          title="Ingresos cerrados mes"
          value={formatCurrency(revenueDelivered)}
          description={`${deliveredOrders.length} órdenes entregadas con cobro registrado.`}
          trend={
            monthlyOrders.length
              ? `${monthlyOrders.length} órdenes generadas este mes`
              : "Sin órdenes registradas este mes"
          }
          intent="neutral"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr_1.2fr]">
        <Card className="space-y-4">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Órdenes en riesgo inmediato</h2>
              <p className="text-sm text-slate-500">
                Más de 12 horas sin actualización o con promesa vencida. Levanta correctivo ya.
              </p>
            </div>
            <Badge intent="danger">{idleOrders.length + delayedOrders.length} detectadas</Badge>
          </header>
          <div className="flex flex-col gap-4">
            {[...delayedOrders, ...idleOrders].slice(0, 6).map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-rose-700">
                      {order.code} · {order.customer.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Promesa:{" "}
                      {order.promisedDate
                        ? format(order.promisedDate, "PPPPp", { locale: es })
                        : "No definida"}
                    </p>
                  </div>
                  <Badge intent="danger">
                    {order.updatedAt < idleThreshold ? "Sin actualización 12h+" : "Promesa vencida"}
                  </Badge>
                </div>
                <div className="text-xs text-slate-600">
                  Técnico asignado: {order.assignedUser?.name ?? "Sin responsable"}
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>
                    Último movimiento: {formatDistanceToNow(order.updatedAt, { addSuffix: true, locale: es })}
                  </span>
                  <span className="hidden sm:inline">·</span>
                  <span>Estado: {order.status}</span>
                </div>
              </div>
            ))}
            {[...delayedOrders, ...idleOrders].length === 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                No hay órdenes con riesgo inmediato. Mantén la disciplina de actualizaciones.
              </div>
            )}
          </div>
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Alertas activas</h2>
              <p className="text-sm text-slate-500">Fraudes, legales e inventario con seguimiento en curso.</p>
            </div>
            <Link href="/alerts" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Ver todo →
            </Link>
          </div>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <Badge intent={alert.severity === "CRITICAL" ? "danger" : "warning"}>{alert.severity}</Badge>
                  <span className="text-xs text-slate-500">
                    {formatDistanceToNow(alert.detectedAt, { addSuffix: true, locale: es })}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-800">{alert.type}</p>
                <p className="mt-1 text-sm text-slate-600">{alert.message}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Orden: {alert.order?.code ?? "N/A"} · Cliente: {alert.order?.customer?.fullName ?? "N/A"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Responsable: {alert.assignedTo?.name ?? "Dueño / Auditor"}
                </p>
              </div>
            ))}
            {alerts.length === 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Sin alertas vigentes. El sistema seguirá monitoreando cada 5 minutos.
              </div>
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.6fr_1.4fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Checklist QA pendiente</h2>
              <p className="text-sm text-slate-500">
                Ítems obligatorios sin cumplir antes de entregar. Sin estas evidencias no se libera nada.
              </p>
            </div>
            <Badge intent="warning">{pendingChecklist.length} ítems</Badge>
          </div>
          <div className="space-y-3">
            {pendingChecklist.map((item) => (
              <div key={item.id} className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-amber-700">{item.order?.code}</span>
                  <Badge intent="warning">{item.label}</Badge>
                </div>
                <p className="mt-2 text-slate-600">
                  Cliente: {item.order?.customer?.fullName} · Técnico: {item.order?.assignedUser?.name ?? "N/A"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Evidencia aún no capturada. Auditoría recibirá reporte si no se completa en la siguiente hora.
                </p>
              </div>
            ))}
            {pendingChecklist.length === 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Checklist 100% al día. Documenta siempre con fotos y firmas digitales.
              </div>
            )}
          </div>
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Movimientos críticos</h2>
              <p className="text-sm text-slate-500">
                Últimas comunicaciones y uso de refacciones vinculados a órdenes.
              </p>
            </div>
            <Badge intent="info">Monitoreo continuo</Badge>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Comunicaciones</p>
              <ul className="mt-2 space-y-2 text-sm">
                {communications.map((log) => (
                  <li key={log.id} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{log.channel}</span>
                      <span>{formatDistanceToNow(log.sentAt, { addSuffix: true, locale: es })}</span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-800">
                      {log.customer?.fullName ?? "Cliente interno"} · {log.order?.code ?? "Sin orden"}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{log.content}</p>
                    <p className="mt-2 text-xs text-slate-400">Atendió: {log.user?.name ?? "Sistema"}</p>
                  </li>
                ))}
                {communications.length === 0 && (
                  <li className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-500">
                    No hay comunicaciones en las últimas horas. Programa seguimientos automáticos.
                  </li>
                )}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Inventario</p>
              <ul className="mt-2 space-y-2 text-sm">
                {inventoryMovements.map((movement) => (
                  <li key={movement.id} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{movement.type}</span>
                      <span>{formatDistanceToNow(movement.createdAt, { addSuffix: true, locale: es })}</span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-800">
                      {movement.item.name} · {movement.item.sku}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Cantidad: {movement.quantity} · Orden: {movement.order?.code ?? "N/A"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">Responsable: {movement.user?.name ?? "Sistema"}</p>
                  </li>
                ))}
                {inventoryMovements.length === 0 && (
                  <li className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-500">
                    Sin movimientos registrados. Revisa auditoría física y registra hallazgos.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_1.8fr]">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Ordenes con hallazgo legal</h2>
            <Badge intent="danger">{legalHoldCandidates.length}</Badge>
          </div>
          <p className="text-sm text-slate-500">
            Ordenes con más de 24h sin documentación completa, firmas pendientes o marcadas como legal hold.
          </p>
          <div className="space-y-3 text-sm">
            {legalHoldCandidates.map((order) => (
              <div key={order.id} className="rounded-xl border border-rose-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-rose-700">{order.code}</span>
                  <Badge intent="danger">{order.legalHold ? "LEGAL HOLD" : "RIESGO"}</Badge>
                </div>
                <p className="mt-2 text-slate-600">{order.customer.fullName}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Sin actualización desde {formatDistanceToNow(order.updatedAt, { locale: es })}.
                  {order.legalHold && " Se bloqueó entrega hasta aclaración legal."}
                </p>
              </div>
            ))}
            {legalHoldCandidates.length === 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Todo en orden legal. Sigue documentando evidencia fotográfica y firmas.
              </div>
            )}
          </div>
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Obligaciones de proceso</h2>
              <p className="text-sm text-slate-500">
                Ordenes con checklist incompleto u omisiones detectadas por auditoría.
              </p>
            </div>
            <Badge intent="warning">{complianceOrders.length}</Badge>
          </div>
          <div className="space-y-3 text-sm">
            {complianceOrders.map((order) => (
              <div key={order.id} className="rounded-xl border border-amber-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">{order.code}</span>
                  <Badge intent="warning">
                    {order.checklistItems.filter((item) => item.isRequired && !item.isCompleted).length} pendientes
                  </Badge>
                </div>
                <p className="mt-2 text-slate-600">
                  Cliente: {order.customer.fullName} · Técnico: {order.assignedUser?.name ?? "N/A"}
                </p>
                <ul className="mt-3 space-y-1 text-xs text-amber-700">
                  {order.checklistItems
                    .filter((item) => item.isRequired && !item.isCompleted)
                    .map((item) => (
                      <li key={item.id}>• {item.label}</li>
                    ))}
                </ul>
              </div>
            ))}
            {complianceOrders.length === 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Sin omisiones detectadas. Continúa aplicando auditorías de rutina.
              </div>
            )}
          </div>
        </Card>
      </section>
      </main>
    </AppShell>
  );
}
