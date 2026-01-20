import { ReactNode } from "react";
import clsx from "clsx";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={clsx("rounded-2xl border border-slate-200 bg-white p-6 shadow-card", className)}>
      {children}
    </div>
  );
}

interface StatProps {
  title: string;
  value: string | number;
  description?: string;
  trend?: string;
  intent?: "neutral" | "good" | "danger";
}

export function StatCard({ title, value, description, trend, intent = "neutral" }: StatProps) {
  const intentClasses =
    intent === "good"
      ? "border-emerald-200 bg-emerald-50"
      : intent === "danger"
      ? "border-rose-200 bg-rose-50"
      : "border-slate-200 bg-white";

  const trendColor =
    intent === "good" ? "text-emerald-600" : intent === "danger" ? "text-rose-600" : "text-slate-500";

  return (
    <div className={clsx("rounded-2xl border p-5 shadow-sm", intentClasses)}>
      <div className="text-sm font-medium text-slate-500">{title}</div>
      <div className="mt-3 text-3xl font-semibold text-slate-900">{value}</div>
      {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
      {trend && <p className={clsx("mt-3 text-xs font-semibold uppercase", trendColor)}>{trend}</p>}
    </div>
  );
}
