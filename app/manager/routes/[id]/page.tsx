import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { statusStyle, type DeliveryStatus } from "@/lib/deliveryStatus";
import { formatDate } from "@/lib/format";
import DriverAssign from "@/components/manager/DriverAssign";
import RemoveFromRouteButton from "@/components/manager/RemoveFromRouteButton";
import AddDeliveriesPanel, {
  type AvailableDelivery,
} from "@/components/manager/AddDeliveriesPanel";

type RouteDetail = {
  id: string;
  route_name: string;
  work_date: string;
  description: string | null;
  driver_id: string | null;
};

type RouteItem = {
  delivery_id: string;
  deliveries: {
    id: string;
    delivery_code: string;
    product_description: string;
    quantity: number;
    delivery_date: string;
    status: DeliveryStatus;
    customers: { name: string } | null;
    customer_addresses: { label: string } | null;
  } | null;
};

type PendingRow = {
  id: string;
  delivery_code: string;
  product_description: string;
  quantity: number;
  delivery_date: string;
  customers: { name: string } | null;
  customer_addresses: { label: string } | null;
};

export default async function RouteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [routeRes, itemsRes, driversRes, pendingRes, usedRes] = await Promise.all([
    supabase
      .from("routes")
      .select("id, route_name, work_date, description, driver_id")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("route_deliveries")
      .select(
        "delivery_id, deliveries(id, delivery_code, product_description, quantity, delivery_date, status, customers(name), customer_addresses(label))"
      )
      .eq("route_id", id),
    supabase.from("profiles").select("id, full_name").eq("role", "driver").order("full_name"),
    supabase
      .from("deliveries")
      .select(
        "id, delivery_code, product_description, quantity, delivery_date, customers(name), customer_addresses(label)"
      )
      .eq("status", "pending")
      .order("delivery_date")
      .order("delivery_code"),
    supabase.from("route_deliveries").select("delivery_id"),
  ]);

  const route = routeRes.data as RouteDetail | null;
  if (!route) notFound();

  const items = ((itemsRes.data ?? []) as unknown as RouteItem[])
    .filter((x) => x.deliveries)
    .sort((a, b) => a.deliveries!.delivery_code.localeCompare(b.deliveries!.delivery_code));

  const drivers = driversRes.data ?? [];

  // รายการรอจัดส่งที่ยังไม่อยู่ในรอบใดเลย
  const usedIds = new Set((usedRes.data ?? []).map((u) => u.delivery_id));
  const available: AvailableDelivery[] = ((pendingRes.data ?? []) as unknown as PendingRow[])
    .filter((p) => !usedIds.has(p.id))
    .map((p) => ({
      id: p.id,
      delivery_code: p.delivery_code,
      product_description: p.product_description,
      quantity: p.quantity,
      delivery_date: p.delivery_date,
      customer_name: p.customers?.name ?? "-",
      address_label: p.customer_addresses?.label ?? "-",
    }));

  const locked = items.some(
    (x) => x.deliveries!.status === "in_transit" || x.deliveries!.status === "delivered"
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/manager/routes"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับไปรายการรอบรถ
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">{route.route_name}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
          <CalendarDays className="h-4 w-4" />
          {formatDate(route.work_date)}
          {route.description && ` · ${route.description}`}
        </p>
      </div>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-800">1. คนขับประจำรอบ</h2>
        <DriverAssign
          routeId={route.id}
          currentDriverId={route.driver_id}
          drivers={drivers}
          locked={locked}
        />
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-800">
          2. รายการขนส่งในรอบนี้ ({items.length})
        </h2>

        {items.length === 0 ? (
          <p className="text-sm text-slate-500">ยังไม่มีรายการ เลือกเพิ่มจากส่วนที่ 3</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">รหัส</th>
                  <th className="py-2 pr-4 font-medium">ลูกค้า / ที่อยู่</th>
                  <th className="py-2 pr-4 font-medium">สินค้า</th>
                  <th className="py-2 pr-4 font-medium">สถานะ</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const d = it.deliveries!;
                  const canRemove = d.status === "pending" || d.status === "assigned";
                  return (
                    <tr key={d.id} className="border-t border-slate-100">
                      <td className="py-3 pr-4 font-medium text-slate-800">{d.delivery_code}</td>
                      <td className="py-3 pr-4">
                        <p className="text-slate-800">{d.customers?.name ?? "-"}</p>
                        <p className="text-xs text-slate-500">{d.customer_addresses?.label ?? "-"}</p>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {d.product_description} x {d.quantity}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[d.status].className}`}
                        >
                          {statusStyle[d.status].label}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {canRemove && (
                          <RemoveFromRouteButton
                            routeId={route.id}
                            deliveryId={d.id}
                            deliveryCode={d.delivery_code}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-800">3. เพิ่มรายการขนส่งเข้ารอบ</h2>
        <AddDeliveriesPanel routeId={route.id} workDate={route.work_date} items={available} />
      </section>
    </div>
  );
}