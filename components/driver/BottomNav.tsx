"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, History as HistoryIcon } from "lucide-react";

const tabs = [
  { href: "/driver", label: "งานของฉัน", icon: ClipboardList },
  { href: "/driver/history", label: "ประวัติ", icon: HistoryIcon },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${
              active ? "text-blue-700" : "text-slate-500"
            }`}
          >
            <Icon className="h-6 w-6" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}