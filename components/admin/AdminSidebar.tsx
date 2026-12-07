"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Home,
  CalendarCheck,
  ArrowLeft,
  BadgeCheck,
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Verifications", href: "/admin/verifications", icon: BadgeCheck },
  { label: "Listings", href: "/admin/listings", icon: Home },
  { label: "Visit Requests", href: "/admin/visits", icon: CalendarCheck },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 shrink-0 bg-gradient-to-b from-emerald-50/80 via-white to-green-50/60 border-r border-emerald-100 min-h-screen sticky top-0 hidden md:flex flex-col">

      {/* Sidebar Header */}
      <div className="px-6 py-6 border-b border-emerald-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-md shadow-emerald-200">
            <Home size={20} className="text-white" />
          </div>

          <div>
            <h2 className="font-bold text-gray-900 text-lg tracking-tight">
              Admin Panel
            </h2>
            <p className="text-xs text-emerald-600 font-medium mt-0.5">
              HomeQuest BD
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-2">
        <p className="px-3 mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-600/70">
          Main Menu
        </p>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;

          const active =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                active
                  ? "bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-md shadow-emerald-200/70"
                  : "text-gray-600 hover:bg-emerald-100/70 hover:text-emerald-700 hover:translate-x-1"
              }`}
            >
              <Icon
                size={19}
                className={`transition-all duration-300 ${
                  active
                    ? "text-white"
                    : "text-emerald-600 group-hover:scale-110"
                }`}
              />

              <span className="flex-1">{item.label}</span>

              {active && (
                <span className="w-1.5 h-1.5 rounded-full bg-white shadow-sm" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Back to Site */}
      <div className="px-3 py-4 border-t border-emerald-100">
        <Link
          href="/"
          className="group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-emerald-100/70 hover:text-emerald-700 transition-all duration-300"
        >
          <ArrowLeft
            size={18}
            className="text-emerald-600 group-hover:-translate-x-1 transition-transform duration-300"
          />

          Back to Site
        </Link>

        <div className="mt-4 mx-3 px-3 py-3 rounded-xl bg-emerald-100/50 border border-emerald-100">
          <p className="text-xs font-semibold text-emerald-800">
            HomeQuest BD
          </p>
          <p className="text-[10px] text-emerald-600 mt-1">
            Admin Dashboard
          </p>
        </div>
      </div>
    </aside>
  );
}