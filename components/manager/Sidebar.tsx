"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Users,
  UserCog,
  Route as RouteIcon,
  Truck,
} from "lucide-react";

const menuItems = [
  { href: "/manager", label: "Dashboard", icon: LayoutDashboard },
  { href: "/manager/deliveries", label: "รายการขนส่ง", icon: Package },
  { href: "/manager/customers", label: "ข้อมูลลูกค้า", icon: Users },
  { href: "/manager/routes", label: "จัดการรอบรถ", icon: RouteIcon },
  { href: "/manager/employees", label: "พนักงาน", icon: UserCog },
];

export default function Sidebar() {
  const pathname = usePathname();

  // หน้า Dashboard ต้องตรงเป๊ะ ส่วนหน้าอื่นให้นับรวมหน้าย่อยด้วย
  const isActive = (href: string) =>
    href === "/manager" ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="flex w-64 shrink-0 flex-col bg-blue-900 text-blue-100">
      <div className="flex h-16 items-center gap-2 px-6 text-white">
        <Truck className="h-6 w-6" />
        <span className="text-xl font-bold">TransFlow</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? "bg-blue-600 text-white"
                  : "hover:bg-blue-800"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}