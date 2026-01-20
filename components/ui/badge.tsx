import clsx from "clsx";

type BadgeIntent = "default" | "success" | "warning" | "danger" | "info";

interface BadgeProps {
  children: React.ReactNode;
  intent?: BadgeIntent;
}

const styles: Record<BadgeIntent, string> = {
  default: "bg-slate-100 text-slate-700 border-slate-200",
  success: "bg-emerald-100 text-emerald-700 border-emerald-200",
  warning: "bg-amber-100 text-amber-700 border-amber-200",
  danger: "bg-rose-100 text-rose-700 border-rose-200",
  info: "bg-blue-100 text-blue-700 border-blue-200"
};

export function Badge({ children, intent = "default" }: BadgeProps) {
  return (
    <span className={clsx("inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold", styles[intent])}>
      {children}
    </span>
  );
}
