import Link from "next/link";
import { clsx } from "clsx";

const colorMap = {
  brand: { bg: "bg-brand-50", icon: "text-brand-600", border: "border-brand-100" },
  blue:  { bg: "bg-blue-50",  icon: "text-blue-600",  border: "border-blue-100" },
  amber: { bg: "bg-amber-50", icon: "text-amber-600", border: "border-amber-100" },
  green: { bg: "bg-green-50", icon: "text-green-600", border: "border-green-100" },
  red:   { bg: "bg-red-50",   icon: "text-red-600",   border: "border-red-100" },
};

export function StatsCard({ title, value, icon: Icon, color, href }) {
  const colors = colorMap[color] || colorMap.brand;

  const content = (
    <div className={clsx("card p-5 flex items-center gap-4", href && "hover:shadow-md transition-shadow")}>
      <div className={clsx("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border", colors.bg, colors.border)}>
        <Icon className={clsx("h-6 w-6", colors.icon)} />
      </div>
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );

  if (href) return <Link href={href}>{content}</Link>;
  return content;
}
