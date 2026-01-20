import { prisma } from "@/lib/prismadb";
import { NewTemplateForm, TemplateList } from "@/components/communications/new-template-form";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layouts/app-shell";

export default async function CommunicationsPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }
  const [templates, logs] = await Promise.all([
    prisma.communicationTemplate.findMany({
      orderBy: { createdAt: "desc" }
    }),
    prisma.communicationLog.findMany({
      orderBy: { sentAt: "desc" },
      take: 12,
      include: {
        customer: { select: { fullName: true } },
        user: { select: { name: true } },
        order: { select: { code: true } }
      }
    })
  ]);

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-6xl space-y-10 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Plantillas y seguimientos</h1>
        <p className="text-sm text-slate-500">
          Define mensajes disciplinados para evitar clientes desatendidos, registrar aprobaciones y blindar cada
          comunicación por WhatsApp, SMS o correo.
        </p>
      </header>

      <NewTemplateForm />

      <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <TemplateList
        templates={templates.map((template) => ({
          id: template.id,
          name: template.name,
          channel: template.channel,
          trigger: template.trigger,
          body: template.body,
          variables: template.variables
            ? template.variables.split(",").map((value) => value.trim()).filter(Boolean)
            : [],
          active: template.active,
          language: template.language
        }))}
        />
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Log de comunicaciones recientes</h2>
            <Badge intent="info">{logs.length}</Badge>
          </div>
          <ul className="space-y-3 text-sm">
            {logs.map((log) => (
              <li key={log.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">
                  {log.channel} · {log.direction} · {new Date(log.sentAt).toLocaleString("es-MX")}
                </p>
                <p className="mt-1 font-semibold text-slate-800">
                  {log.customer?.fullName ?? "Cliente interno"} · {log.order?.code ?? "Sin orden"}
                </p>
                <p className="mt-1 text-xs text-slate-500">{log.content}</p>
                <p className="mt-2 text-xs text-slate-400">Atendió: {log.user?.name ?? "Sistema"}</p>
              </li>
            ))}
            {!logs.length && (
              <li className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                Aún no hay mensajes registrados. Usa plantillas para contactar a clientes y evidenciar seguimientos.
              </li>
            )}
          </ul>
        </Card>
      </section>
      </main>
    </AppShell>
  );
}
