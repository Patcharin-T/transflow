import { MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { statusStyle, type DeliveryStatus } from "@/lib/deliveryStatus";

type HistoryJob = {
  id: string;
  delivery_code: string;
  product_description: string;
  quantity: number;
  status: DeliveryStatus;
  delivered_at: string | null;
  customers: { name: string } | null;
  customer_addresses: { label: string; address_line: string } | null;
};

type HistoryRoute = {
  id: string;
  route_name: string;
  route_deliveries: { deliveries: HistoryJob | null }[];
};

const MAX_ITEMS = 50;

export default async function DriverHistoryPage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("routes")
    .select(
      "id, route_name, route_deliveries(deliveries(id, delivery_code, product_description, quantity, status, delivered_at, customers(name), customer_addresses(label, address_line)))"
    )
    .eq("driver_id", profile.id);

  const jobs = ((data ?? []) as unknown as HistoryRoute[])
    .flatMap((r) =>
      r.route_deliveries
        .map((x) => x.deliveries)
        .filter((d): d is HistoryJob => d !== null && d.status === "delivered")
        .map((d) => ({ ...d, routeName: r.route_name }))
    )
    // ล่าสุดขึ้นก่อน
    .sort(
      (a, b) =>
        new Date(b.delivered_at ?? 0).getTime() -
        new Date(a.delivered_at ?? 0).getTime()
    );

  const shown = jobs.slice(0, MAX_ITEMS);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">ประวัติการจัดส่ง</h1>
        <p className="text-sm text-slate-500">จัดส่งสำเร็จแล้ว {jobs.length} รายการ</p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง
        </p>
      )}

      {shown.length === 0 && !error && (
        <div className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow-sm">
          ยังไม่มีประวัติการจัดส่ง
        </div>
      )}

      {shown.map((j) => (
        <div key={j.id} className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">{j.delivery_code}</span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle.delivered.className}`}
            >
              {statusStyle.delivered.label}
            </span>
          </div>

          <p className="mt-2 font-medium text-slate-800">
            {j.customers?.name ?? "-"}
            {j.customer_addresses && ` (${j.customer_addresses.label})`}
          </p>

          <p className="mt-2 flex gap-2 text-sm text-slate-600">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            {j.customer_addresses?.address_line ?? "-"}
          </p>

          <p className="mt-2 text-sm text-slate-500">
            สินค้า: {j.product_description} x {j.quantity}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            รอบรถ: {j.routeName}
          </p>
          <p className="mt-1 text-sm font-medium text-green-700">
            จัดส่งเมื่อ {j.delivered_at ? formatDateTime(j.delivered_at) : "-"}
          </p>
        </div>
      ))}

      {jobs.length > MAX_ITEMS && (
        <p className="text-center text-sm text-slate-400">
          แสดง {MAX_ITEMS} รายการล่าสุด
        </p>
      )}
    </div>
  );
}