import { LogOut } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

export default function Header({ name }: { name: string }) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
      <h2 className="text-lg font-semibold text-slate-800">
        ระบบบริหารจัดการการขนส่ง
      </h2>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium text-slate-800">{name}</p>
          <p className="text-xs text-slate-500">Transport Manager</p>
        </div>
        <LogoutButton className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">
          <LogOut className="h-4 w-4" />
          ออกจากระบบ
        </LogoutButton>
      </div>
    </header>
  );
}