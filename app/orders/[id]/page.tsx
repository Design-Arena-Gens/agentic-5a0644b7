import { prisma } from "@/lib/prismadb";
import { notFound, redirect } from "next/navigation";
import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusManager } from "@/components/orders/status-manager";
import { ChecklistItemControl } from "@/components/orders/checklist-item";
import { getCurrentSession } from "@/lib/auth";
import { AppShell } from "@/components/layouts/app-shell";

const statusOrder = [
  "INTAKE",
  "DIAGNOSIS",
  "WAITING_PARTS",
  "IN_REPAIR",
  "QA",
  "READY_FOR_PICKUP",
  "DELIVERED"
];

const statusLabel: Record<string, string> = {
  INTAKE: "Recepción estricta",
  DIAGNOSIS: "Diagnóstico documentado",
  WAITING_PARTS: "Esperando refacciones",
  IN_REPAIR: "Trabajo técnico",
  QA: "Control de calidad",
  READY_FOR_PICKUP: "Listo para entrega",
  DELIVERED: "Entregado con acta",
  CANCELLED: "Cancelado con acta",
  ESCALATED: "Escalado a dirección"
};

const typeLabel: Record<string, string> = {
  STATUS_CHANGE: "Cambio de estado",
  NOTE: "Nota interna",
  CUSTOMER_UPDATE: "Actualización cliente",
  INVENTORY_USAGE: "Movimiento inventario",
  ALERT: "Alerta de riesgo",
  ESCALATION: "Escalamiento"
};

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }
  const order = await prisma.repairOrder.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      device: true,
      assignedUser: true,
      intakeUser: true,
      qaUser: true,
      checklistItems: {
        orderBy: { label: "asc" }
      },
      timeline: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true } }
        }
      },
      inventoryUsage: {
        include: {
          item: true,
          user: { select: { name: true } }
        }
      },
      alerts: {
        orderBy: { detectedAt: "desc" },
        include: {
          assignedTo: { select: { name: true } }
        }
      },
      communications: {
        orderBy: { sentAt: "desc" },
        include: {
          user: { select: { name: true } }
        },
        take: 12
      },
      contracts: {
        orderBy: { createdAt: "desc" }
      },
      documents: true,
      auditLogs: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          user: { select: { name: true } }
        }
      }
    }
  });

  if (!order) {
    notFound();
  }

  const latestContract = order.contracts[0];
  const statusIndex = Math.max(statusOrder.indexOf(order.status), 0);

  const currency = (value?: any) =>
    value !== null && value !== undefined
      ? new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(value))
      : "—";

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-7xl space-y-8 px-6 py-10">
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Orden {order.code}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Cliente {order.customer.fullName} · Equipo {order.device.brand} {order.device.model}
            </p>
            <p className="text-xs text-slate-400">
              Registrada: {format(order.intakeDate, "PPPPp", { locale: es })} por {order.intakeUser.name}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge intent={order.status === "DELIVERED" ? "success" : order.status === "CANCELLED" ? "danger" : "info"}>
              {statusLabel[order.status] ?? order.status}
            </Badge>
            <Link
              href={`/api/orders/${order.id}/contract`}
              className="text-sm font-semibold text-brand-600 underline decoration-dotted hover:text-brand-700"
            >
              Descargar contrato PDF
            </Link>
            <Link
              href={`/api/orders/${order.id}/handover-report`}
              className="text-xs font-semibold text-slate-500 underline decoration-dotted hover:text-slate-700"
            >
              Generar acta de entrega
            </Link>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Equipo</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Marca / Modelo</dt>
                <dd className="font-semibold text-slate-800">
                  {order.device.brand} · {order.device.model}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">IMEI</dt>
                <dd className="font-mono text-xs text-slate-700">{order.device.imei ?? "N/A"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Serie</dt>
                <dd className="font-mono text-xs text-slate-700">{order.device.serialNumber ?? "N/A"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Color / Almacenamiento</dt>
                <dd className="text-slate-700">
                  {order.device.color ?? "N/A"} / {order.device.storage ?? "N/A"}
                </dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Costos y garantías</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Cotización</dt>
                <dd className="font-semibold text-slate-800">{currency(order.quotedAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Piezas</dt>
                <dd className="text-slate-700">{currency(order.partsCost)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Horas reales</dt>
                <dd className="text-slate-700">
                  {order.laborHoursActual ? Number(order.laborHoursActual) : "—"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Monto final</dt>
                <dd className="font-semibold text-slate-800">{currency(order.finalAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Garantía</dt>
                <dd className="text-slate-700">{order.warrantyDays} días</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Control operativo</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Promesa de entrega</dt>
                <dd className="text-slate-700">
                  {order.promisedDate ? format(order.promisedDate, "PPp", { locale: es }) : "No definida"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Técnico asignado</dt>
                <dd className="text-slate-700">{order.assignedUser?.name ?? "Sin asignar"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Legal hold</dt>
                <dd className="text-slate-700">{order.legalHold ? "Activo" : "No"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Requiere firma</dt>
                <dd className="text-slate-700">{order.requiresSignature ? "Sí" : "No"}</dd>
              </div>
            </dl>
          </Card>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-700">Descripción inicial</p>
          <p className="mt-1 text-sm text-slate-500">{order.issueDescription}</p>
        </div>
        {order.intakeFindings && (
          <div>
            <p className="text-sm font-semibold text-slate-700">Hallazgos en recepción</p>
            <p className="mt-1 text-sm text-slate-500">{order.intakeFindings}</p>
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Flujo de estado</h2>
          <div className="flex flex-col gap-3">
            {statusOrder.map((status, index) => {
              const reached = index <= statusIndex || order.status === status;
              return (
                <div key={status} className="flex items-center gap-4">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                      reached ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{statusLabel[status]}</p>
                    <p className="text-xs text-slate-500">
                      {reached ? "Cumplido" : "Pendiente"} · Control interno exige evidencia
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <StatusManager
          orderId={order.id}
          currentStatus={order.status}
          finalAmount={order.finalAmount ? Number(order.finalAmount) : undefined}
          partsCost={order.partsCost ? Number(order.partsCost) : undefined}
          laborHoursActual={order.laborHoursActual ? Number(order.laborHoursActual) : undefined}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1.6fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Checklist de control</h2>
            <Badge intent="warning">
              {order.checklistItems.filter((item) => item.isRequired && !item.isCompleted).length} pendientes
            </Badge>
          </div>
          <div className="space-y-3">
            {order.checklistItems.map((item) => (
              <ChecklistItemControl
                key={item.id}
                id={item.id}
                label={item.label}
                isCompleted={item.isCompleted}
                isRequired={item.isRequired}
                notes={item.notes}
                evidenceUrl={item.evidenceUrl}
                orderId={order.id}
              />
            ))}
          </div>
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Bitácora</h2>
            <Badge intent="info">{order.timeline.length} eventos</Badge>
          </div>
          <ul className="space-y-3 text-sm">
            {order.timeline.map((event) => (
              <li key={event.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{typeLabel[event.type] ?? event.type}</span>
                  <span>{formatDistanceToNow(event.createdAt, { addSuffix: true, locale: es })}</span>
                </div>
                <p className="mt-2 font-semibold text-slate-800">{event.description}</p>
                <p className="mt-1 text-xs text-slate-400">Responsable: {event.user?.name ?? "Sistema"}</p>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.3fr_1.7fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Alertas</h2>
            <Badge intent={order.alerts.some((a) => a.severity === "CRITICAL") ? "danger" : "info"}>
              {order.alerts.length} registradas
            </Badge>
          </div>
          <div className="space-y-3 text-sm">
            {order.alerts.map((alert) => (
              <div key={alert.id} className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                <p className="text-xs font-semibold uppercase text-rose-600">
                  {alert.severity} · {alert.type}
                </p>
                <p className="mt-2 text-slate-700">{alert.message}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Detectado {formatDistanceToNow(alert.detectedAt, { addSuffix: true, locale: es })} · Responsable:{" "}
                  {alert.assignedTo?.name ?? "Dueño"}
                </p>
              </div>
            ))}
            {!order.alerts.length && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                Sin alertas activas. Mantén auditorías recurrentes.
              </div>
            )}
          </div>
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Movimientos y comunicaciones</h2>
            <Badge intent="info">{order.communications.length} interacciones</Badge>
          </div>
          <div className="space-y-6 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Inventario ligado</p>
              <ul className="mt-2 space-y-2">
                {order.inventoryUsage.map((movement) => (
                  <li key={movement.id} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{movement.type}</span>
                      <span>{formatDistanceToNow(movement.createdAt, { addSuffix: true, locale: es })}</span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-800">
                      {movement.item.name} · {movement.quantity} unidades
                    </p>
                    <p className="mt-1 text-xs text-slate-400">Responsable: {movement.user?.name ?? "Sistema"}</p>
                  </li>
                ))}
                {!order.inventoryUsage.length && (
                  <li className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-500">
                    Aún no se registran salidas de refacciones.
                  </li>
                )}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Comunicaciones a cliente</p>
              <ul className="mt-2 space-y-2">
                {order.communications.map((log) => (
                  <li key={log.id} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{log.channel}</span>
                      <span>{formatDistanceToNow(log.sentAt, { addSuffix: true, locale: es })}</span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-800">{log.direction === "OUTBOUND" ? "Enviado" : "Recibido"}</p>
                    <p className="mt-1 text-xs text-slate-500">{log.content}</p>
                    <p className="mt-2 text-xs text-slate-400">Operador: {log.user?.name ?? "Sistema"}</p>
                  </li>
                ))}
                {!order.communications.length && (
                  <li className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-500">
                    No hay comunicaciones registradas. El sistema alertará si pasan 24 horas sin contacto.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.3fr_1.7fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Contrato generado</h2>
            <Badge intent="info">Versión {latestContract?.version ?? 1}</Badge>
          </div>
          {latestContract ? (
            <div className="space-y-3 text-sm text-slate-600">
              <div>
                <p className="font-semibold text-slate-800">Términos de servicio</p>
                <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs">
                  {latestContract.terms}
                </pre>
              </div>
              <div>
                <p className="font-semibold text-slate-800">Cláusulas de garantía</p>
                <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs">
                  {latestContract.warrantyClauses}
                </pre>
              </div>
              <div>
                <p className="font-semibold text-slate-800">Blindaje legal</p>
                <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs">
                  {latestContract.liabilityClauses}
                </pre>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Aún no se ha generado contrato. Usa el botón para descargar PDF.</p>
          )}
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Auditoría interna</h2>
            <Badge intent="info">{order.auditLogs.length} registros</Badge>
          </div>
          <ul className="space-y-2 text-sm">
            {order.auditLogs.map((log) => (
              <li key={log.id} className="rounded-lg bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{formatDistanceToNow(log.createdAt, { addSuffix: true, locale: es })}</span>
                  <span>{log.user?.name ?? "Sistema"}</span>
                </div>
                <p className="mt-1 font-semibold text-slate-800">{log.action}</p>
                <pre className="mt-1 whitespace-pre-wrap text-xs text-slate-500">
                  {JSON.stringify(log.current, null, 2)}
                </pre>
              </li>
            ))}
            {!order.auditLogs.length && (
              <li className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-500">
                Sin registros. Cada acción realizada aquí quedará registrada con sellos de tiempo.
              </li>
            )}
          </ul>
        </Card>
      </section>
      </main>
    </AppShell>
  );
}
