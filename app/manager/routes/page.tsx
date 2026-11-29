import Link from "next/link";
import { CalendarDays, Package, User } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import type { Route } from "@/types/route";
import RouteFormModal from "@/components/manager/RouteFormModal";
import DeleteRouteButton from "@/components/manager/DeleteRouteButton";

export default async function RoutesPage() {
  const supabase = await createClient();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

  const { data, error } = await supabase
    .from("routes")
    .select(
      "id, route_name, work_date, description, driver_id, profiles(full_name), route_deliveries(delivery_id, deliveries(status))"
    )
    .order("work_date", { ascending: false })
    .order("created_at", { ascending: false });

  const routes = (data ?? []) as unknown as Route[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">จัดการรอบรถ</h1>
        <RouteFormModal defaultDate={today} />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          โหลดข้อมูลไม่สำเร็จ: {error.message}
        </p>
      )}

      {routes.length === 0 && !error ? (
        <div className="rounded-xl bg-white p-10 text-center text-slate-500 shadow-sm">
          ยังไม่มีรอบรถ กด {'"สร้างรอบรถ"'} เพื่อเริ่มต้น
        </div>
      ) : (
        <div className="space-y-3">
          {routes.map((r) => {
            const total = r.route_deliveries.length;
            const delivered = r.route_deliveries.filter(
              (x) => x.deliveries?.status === "delivered"
            ).length;

            return (
              <div key={r.id} className="rounded-xl bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-slate-800">{r.route_name}</p>
                    {r.description && (
                      <p className="text-sm text-slate-500">{r.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/manager/routes/${r.id}`}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      จัดการรอบรถ
                    </Link>
                    <RouteFormModal
                      route={{
                        id: r.id,
                        route_name: r.route_name,
                        work_date: r.work_date,
                        description: r.description,
                      }}
                      defaultDate={today}
                    />
                    <DeleteRouteButton routeId={r.id} routeName={r.route_name} />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-blue-600" />
                    {formatDate(r.work_date)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <User className="h-4 w-4 text-blue-600" />
                    {r.profiles?.full_name ?? (
                      <span className="text-amber-600">ยังไม่ได้มอบหมายคนขับ</span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-blue-600" />
                    {total} รายการ{total > 0 && ` (สำเร็จ ${delivered})`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}