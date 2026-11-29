import { LogOut } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";

export default function DriverHeader({ name }: { name: string }) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between bg-blue-700 px-4 text-white">
      <div>
        <p className="text-base font-bold leading-tight">TransFlow</p>
        <p className="text-xs text-blue-100">{name}</p>
      </div>
      <LogoutButton
        aria-label="ออกจากระบบ"
        className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-blue-600"
      >
        <LogOut className="h-5 w-5" />
      </LogoutButton>
    </header>
  );
}