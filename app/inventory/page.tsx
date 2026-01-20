import { prisma } from "@/lib/prismadb";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NewInventoryItemForm } from "@/components/inventory/new-item-form";
import { InventoryMovementForm } from "@/components/inventory/movement-form";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layouts/app-shell";

export default async function InventoryPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }
  const [items, movements] = await Promise.all([
    prisma.inventoryItem.findMany({
      orderBy: { name: "asc" }
    }),
    prisma.inventoryTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        item: true,
        order: { select: { code: true } },
        user: { select: { name: true } }
      }
    })
  ]);

  const lowStock = items.filter((item) => item.quantity <= item.minLevel);

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-7xl space-y-10 px-6 py-10">
      <header className="space-y-4">
        <h1 className="text-3xl font-bold text-slate-900">Inventario blindado</h1>
        <p className="text-sm text-slate-500">
          Controla entradas y salidas, detecta inventario fantasma y bloquea pérdidas internas. Cada movimiento
          requiere responsable y evidencia.
        </p>
        <Badge intent={lowStock.length ? "danger" : "success"}>
          {lowStock.length ? `${lowStock.length} productos en alerta` : "Stock en niveles seguros"}
        </Badge>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <NewInventoryItemForm />
        <InventoryMovementForm items={items.map((item) => ({ id: item.id, name: item.name, sku: item.sku }))} />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1.6fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Inventario maestro</h2>
            <Badge intent="info">{items.length} artículos</Badge>
          </div>
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-white text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Artículo</th>
                <th className="px-6 py-3 text-left">SKU</th>
                <th className="px-6 py-3 text-left">Ubicación</th>
                <th className="px-6 py-3 text-center">Stock</th>
                <th className="px-6 py-3 text-left">Última auditoría</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const alert = item.quantity <= item.minLevel;
                return (
                  <tr key={item.id} className={alert ? "bg-rose-50/60" : ""}>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800">{item.name}</p>
                      <p className="text-xs text-slate-400">{item.category ?? "Sin categoría"}</p>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-600">{item.sku}</td>
                    <td className="px-6 py-4 text-slate-600">{item.location ?? "No asignada"}</td>
                    <td className="px-6 py-4 text-center">
                      <Badge intent={alert ? "danger" : "success"}>
                        {item.quantity} / mínimo {item.minLevel}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {item.lastAuditDate
                        ? formatDistanceToNow(item.lastAuditDate, { addSuffix: true, locale: es })
                        : "Sin auditoría"}
                    </td>
                  </tr>
                );
              })}
              {!items.length && (
                <tr>
                  <td className="px-6 py-10 text-center text-sm text-slate-500" colSpan={5}>
                    Aún no hay artículos registrados. Carga tus refacciones y consumibles antes de operar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Últimos movimientos</h2>
            <Badge intent="info">{movements.length}</Badge>
          </div>
          <ul className="space-y-3 text-sm">
            {movements.map((movement) => (
              <li key={movement.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{movement.type}</span>
                  <span>{formatDistanceToNow(movement.createdAt, { addSuffix: true, locale: es })}</span>
                </div>
                <p className="mt-1 font-semibold text-slate-800">{movement.item.name}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Cantidad: {movement.quantity} · Orden: {movement.order?.code ?? "N/A"}
                </p>
                <p className="mt-1 text-xs text-slate-400">Responsable: {movement.user?.name ?? "Sistema"}</p>
                {movement.note && (
                  <p className="mt-1 text-xs text-slate-400">Nota: {movement.note}</p>
                )}
              </li>
            ))}
            {!movements.length && (
              <li className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                Sin movimientos registrados. Usa el formulario para documentar entradas y salidas.
              </li>
            )}
          </ul>
        </Card>
      </section>
      </main>
    </AppShell>
  );
}
