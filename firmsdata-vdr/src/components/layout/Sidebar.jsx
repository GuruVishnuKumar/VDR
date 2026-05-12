"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, FolderOpen, Users, MessageSquare,
  BarChart2, Settings, Shield, Building2, Bookmark,
  Clock, LogOut,
} from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["company_owner", "super_admin", "admin", "sub_admin", "external_user"] },
  { href: "/dashboard/rooms", label: "Data Rooms", icon: FolderOpen, roles: ["company_owner", "super_admin", "admin", "sub_admin", "external_user"] },
  { href: "/dashboard/groups", label: "Groups", icon: Users, roles: ["super_admin", "admin", "sub_admin"] },
  { href: "/dashboard/qa", label: "Q&A", icon: MessageSquare, roles: ["company_owner", "super_admin", "admin", "sub_admin", "external_user"] },
  { href: "/dashboard/bookmarks", label: "Bookmarks", icon: Bookmark, roles: ["company_owner", "super_admin", "admin", "sub_admin", "external_user"] },
  { href: "/dashboard/recent", label: "Recent", icon: Clock, roles: ["company_owner", "super_admin", "admin", "sub_admin", "external_user"] },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart2, roles: ["company_owner", "super_admin", "admin"] },
  { href: "/dashboard/audit-logs", label: "Audit Logs", icon: Shield, roles: ["company_owner", "super_admin", "admin"] },
  { href: "/dashboard/users", label: "Users", icon: Users, roles: ["company_owner", "super_admin", "admin"] },
  { href: "/dashboard/companies", label: "Companies", icon: Building2, roles: ["company_owner"] },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["company_owner", "super_admin", "admin"] },
];

export function Sidebar({ user }) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="flex w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-white font-bold text-sm">
          F
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">FirmsData VDR</p>
          <p className="text-xs text-gray-400 truncate max-w-[140px]">
            {user.company_name || "Platform"}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-50 text-brand-700"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon className={clsx("h-4 w-4 shrink-0", isActive ? "text-brand-600" : "text-gray-400")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-gray-200 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700 text-xs font-bold uppercase">
            {user.full_name.slice(0, 2)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-900 truncate">{user.full_name}</p>
            <p className="text-xs text-gray-400 truncate capitalize">{user.role.replace("_", " ")}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-gray-400 hover:text-red-500 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
