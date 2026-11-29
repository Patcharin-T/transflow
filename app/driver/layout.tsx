import DriverHeader from "@/components/driver/DriverHeade";
import BottomNav from "@/components/driver/BottomNav";
import { requireRole } from "@/lib/auth";

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRole("driver");

  return (
    <div className="min-h-screen bg-slate-200">
      <div className="mx-auto min-h-screen max-w-md bg-slate-50">
        <DriverHeader name={profile.full_name} />
        <main className="p-4 pb-24">{children}</main>
        <BottomNav />
      </div>
    </div>
  );
}