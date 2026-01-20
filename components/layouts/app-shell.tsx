"use client";

import Link from "next/link";
import clsx from "clsx";
import { ReactNode } from "react";
import { SignOutButton } from "./signout-button";
import { usePathname } from "next/navigation";

interface AppShellProps {
  user: {
    name?: string | null;
    role?: string;
  };
  children: ReactNode;
}

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/orders", label: "Órdenes" },
  { href: "/inventory", label: "Inventario" },
  { href: "/alerts", label: "Alertas" },
  { href: "/communications", label: "Comunicaciones" },
  { href: "/compliance", label: "Cumplimiento" }
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white/90 px-6 py-8 text-sm font-medium text-slate-600 lg:flex">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-widest text-brand-600">SeguraCel</p>
          <p className="text-lg font-semibold text-slate-900">Control Total</p>
        </div>
        <nav className="space-y-2">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "block rounded-xl px-4 py-2 transition",
              pathname.startsWith(item.href)
                ? "bg-brand-600 text-white"
                : "hover:bg-brand-50 hover:text-brand-600"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="text-xs uppercase tracking-widest text-slate-400">{user.role}</p>
          </div>
          <SignOutButton />
        </header>
        <div className="flex-1 bg-slate-100/60">{children}</div>
      </div>
    </div>
  );
}
