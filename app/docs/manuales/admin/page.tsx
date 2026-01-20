import { readFile } from "fs/promises";
import path from "path";
import { AppShell } from "@/components/layouts/app-shell";
import { getCurrentSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ManualAdminPage() {
  const session = await getCurrentSession();
  if (!session?.user) {
    redirect("/login");
  }

  const manualPath = path.join(process.cwd(), "docs", "manuales", "admin.md");
  const content = await readFile(manualPath, "utf-8");

  return (
    <AppShell user={session.user}>
      <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-10">
        <h1 className="text-3xl font-bold text-slate-900">Manual administrativo</h1>
        <p className="text-sm text-slate-500">
          Guía para dueños y gerentes: seguridad, auditoría y operación de alto control.
        </p>
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <pre className="whitespace-pre-wrap text-sm text-slate-700">{content}</pre>
        </article>
      </main>
    </AppShell>
  );
}
