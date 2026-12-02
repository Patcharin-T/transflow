import Link from "next/link";
import { Pencil, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { statusStyle } from "@/lib/deliveryStatus";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Delivery } from "@/types/delivery";
import DeleteButton from "@/components/manager/DeleteButton";
import ProofViewer from "@/components/manager/ProofViewer";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_MATCH = "00000000-0000-0000-0000-000000000000";

function getRoute(d: Delivery) {
  const link = Array.isArray(d.route_deliveries)
    ? d.route_deliveries[0]
    : d.route_deliveries;
  return link?.routes ?? null;
}

export default async function DeliveriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; date?: string; driver?: string }>;
}) {
  const { q, status, date, driver } = await searchParams;
  const keyword = (q ?? "").replace(/[,()%*]/g, "").trim();

  const supabase = await createClient();

  const { data: drivers } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "driver")
    .order("full_name");

  let query = supabase
    .from("deliveries")
    .select(
      "id, delivery_code, bill_number, product_description, quantity, delivery_date, note, status, delivered_at, customers(customer_code, name), customer_addresses(label), route_deliveries(routes(route_name, profiles(full_name)))"
    )
    .order("delivery_date", { ascending: false })
    .order("delivery_code", { ascending: false });

  // กรองตามสถานะ (รับเฉพาะค่าที่ระบบรู้จัก)
  if (status && status in statusStyle) {
    query = query.eq("status", status);
  }

  // กรองตามวันที่จัดส่ง (รูปแบบ YYYY-MM-DD)
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    query = query.eq("delivery_date", date);
  }

  // กรองตามคนขับ: หารอบรถของคนขับ -> หารายการในรอบ -> กรองด้วย id
  if (driver && UUID_RE.test(driver)) {
    const { data: driverRoutes } = await supabase
      .from("routes")
      .select("id")
      .eq("driver_id", driver);
    const routeIds = (driverRoutes ?? []).map((r) => r.id);

    let deliveryIds: string[] = [];
    if (routeIds.length > 0) {
      const { data: links } = await supabase
        .from("route_deliveries")
        .select("delivery_id")
        .in("route_id", routeIds);
      deliveryIds = (links ?? []).map((l) => l.delivery_id);
    }
    query = query.in("id", deliveryIds.length > 0 ? deliveryIds : [NO_MATCH]);
  }

  // ค้นหาด้วย รหัสรายการ / สินค้า / ชื่อหรือรหัสลูกค้า
  if (keyword) {
    const { data: matched } = await supabase
      .from("customers")
      .select("id")
      .or(`name.ilike.%${keyword}%,customer_code.ilike.%${keyword}%`);
    const customerIds = (matched ?? []).map((c) => c.id);

    const conditions = [
      `delivery_code.ilike.%${keyword}%`,
      `product_description.ilike.%${keyword}%`,
      `bill_number.ilike.%${keyword}%`,
    ];
    if (customerIds.length > 0) {
      conditions.push(`customer_id.in.(${customerIds.join(",")})`);
    }
    query = query.or(conditions.join(","));
  }

  const { data, error } = await query;
  const deliveries = (data ?? []) as unknown as Delivery[];

  const selectClass =
    "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-600";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">รายการขนส่ง</h1>
        <Link
          href="/manager/deliveries/new"
          className="flex h-10 items-center gap-1 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          เพิ่มรายการขนส่ง
        </Link>
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
        <div className="min-w-56 flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">ค้นหา</label>
          <input
            name="q"
            defaultValue={keyword}
            placeholder="รหัสรายการ, เลขที่บิล, ลูกค้า, สินค้า"
            className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">สถานะ</label>
          <select name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">ทั้งหมด</option>
            {Object.entries(statusStyle).map(([value, s]) => (
              <option key={value} value={value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">คนขับ</label>
          <select name="driver" defaultValue={driver ?? ""} className={selectClass}>
            <option value="">ทั้งหมด</option>
            {(drivers ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">วันที่จัดส่ง</label>
          <input
            type="date"
            name="date"
            defaultValue={date ?? ""}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
          />
        </div>

        <button
          type="submit"
          className="flex h-10 items-center gap-1 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Search className="h-4 w-4" />
          ค้นหา
        </button>
        <Link
          href="/manager/deliveries"
          className="flex h-10 items-center rounded-lg border border-slate-300 px-4 text-sm text-slate-600 hover:bg-slate-100"
        >
          ล้าง
        </Link>
      </form>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          โหลดข้อมูลไม่สำเร็จ: {error.message}
        </p>
      )}

      <p className="text-sm text-slate-500">พบ {deliveries.length} รายการ</p>

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">รหัส</th>
              <th className="px-5 py-3 font-medium">ลูกค้า / ที่อยู่</th>
              <th className="px-5 py-3 font-medium">สินค้า</th>
              <th className="px-5 py-3 font-medium">วันที่จัดส่ง</th>
              <th className="px-5 py-3 font-medium">คนขับ / รอบรถ</th>
              <th className="px-5 py-3 font-medium">สถานะ</th>
              <th className="px-5 py-3 font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {deliveries.length === 0 && !error && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                  ไม่พบรายการขนส่ง
                </td>
              </tr>
            )}
            {deliveries.map((d) => {
              const route = getRoute(d);
              return (
                <tr key={d.id} className="border-t border-slate-100 align-top">
                  <td className="px-5 py-3 font-medium">
                    <Link
                      href={`/manager/deliveries/${d.id}`}
                      className="text-blue-700 hover:underline"
                    >
                      {d.delivery_code}
                    </Link>
                      {d.bill_number && (
                      <p className="text-xs font-normal text-slate-500">
                        บิล {d.bill_number}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-slate-800">{d.customers?.name ?? "-"}</p>
                    <p className="text-xs text-slate-500">{d.customer_addresses?.label ?? "-"}</p>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {d.product_description} x {d.quantity}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(d.delivery_date)}</td>
                  <td className="px-5 py-3">
                    {route ? (
                      <>
                        <p className="text-slate-800">
                          {route.profiles?.full_name ?? (
                            <span className="text-amber-600">ยังไม่มอบหมายคนขับ</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{route.route_name}</p>
                      </>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[d.status].className}`}
                    >
                      {statusStyle[d.status].label}
                    </span>
                    {d.status === "delivered" && d.delivered_at && (
                      <p className="mt-1 text-xs text-slate-500">
                        จัดส่งเมื่อ {formatDateTime(d.delivered_at)}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      {(d.status === "pending" || d.status === "assigned") && (
                        <Link
                          href={`/manager/deliveries/${d.id}/edit`}
                          className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          แก้ไข
                        </Link>
                      )}
                      {d.status === "pending" && (
                        <DeleteButton
                          table="deliveries"
                          id={d.id}
                          confirmText={`ลบรายการขนส่ง ${d.delivery_code}?`}
                        />
                      )}
                      {d.status === "delivered" && (
                        <ProofViewer deliveryId={d.id} code={d.delivery_code} />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}