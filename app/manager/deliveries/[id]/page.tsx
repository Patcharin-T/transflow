import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Pencil, Phone, User } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { statusStyle, type DeliveryStatus } from "@/lib/deliveryStatus";
import { formatDate, formatDateTime } from "@/lib/format";
import ProofViewer from "@/components/manager/ProofViewer";

type RouteInfo = {
  route_name: string;
  work_date: string;
  profiles: { full_name: string; phone: string | null } | null;
};

type DeliveryDetail = {
  id: string;
  delivery_code: string;
  bill_number: string | null;
  product_description: string;
  quantity: number;
  delivery_date: string;
  note: string | null;
  status: DeliveryStatus;
  delivered_at: string | null;
  created_by: string | null;
  created_at: string;
  customers: { customer_code: string; name: string; phone: string | null } | null;
  customer_addresses: {
    label: string;
    address_line: string;
    contact_name: string | null;
    contact_phone: string | null;
  } | null;
  route_deliveries: { routes: RouteInfo | null } | { routes: RouteInfo | null }[] | null;
};

type StatusLog = {
  old_status: DeliveryStatus | null;
  new_status: DeliveryStatus;
  changed_by: string | null;
  changed_at: string;
};

export default async function DeliveryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [deliveryRes, logsRes] = await Promise.all([
    supabase
      .from("deliveries")
      .select(
        "id, delivery_code, bill_number, product_description, quantity, delivery_date, note, status, delivered_at, created_by, created_at, customers(customer_code, name, phone), customer_addresses(label, address_line, contact_name, contact_phone), route_deliveries(routes(route_name, work_date, profiles(full_name, phone)))"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("delivery_status_logs")
      .select("old_status, new_status, changed_by, changed_at")
      .eq("delivery_id", id)
      .order("changed_at"),
  ]);

  const d = deliveryRes.data as unknown as DeliveryDetail | null;
  if (!d) notFound();

  const logs = (logsRes.data ?? []) as StatusLog[];

  // หาชื่อคนที่เกี่ยวข้อง (ผู้สร้างรายการ และผู้เปลี่ยนสถานะ)
  const userIds = Array.from(
    new Set(
      [d.created_by, ...logs.map((l) => l.changed_by)].filter(
        (x): x is string => !!x
      )
    )
  );
  const names = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: people } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", userIds);
    (people ?? []).forEach((p) => names.set(p.id, p.full_name));
  }

  const link = Array.isArray(d.route_deliveries)
    ? d.route_deliveries[0]
    : d.route_deliveries;
  const route = link?.routes ?? null;
  const editable = d.status === "pending" || d.status === "assigned";

  const row = "flex justify-between gap-4 border-t border-slate-100 py-2.5 text-sm first:border-t-0";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/manager/deliveries"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับไปรายการขนส่ง
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800">{d.delivery_code}</h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[d.status].className}`}
            >
              {statusStyle[d.status].label}
            </span>
          </div>
          <div className="flex gap-2">
            {editable && (
              <Link
                href={`/manager/deliveries/${d.id}/edit`}
                className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                แก้ไข
              </Link>
            )}
            {d.status === "delivered" && (
              <ProofViewer deliveryId={d.id} code={d.delivery_code} />
            )}
          </div>
        </div>
      </div>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-2 font-semibold text-slate-800">ข้อมูลรายการ</h2>
        <div>
          <div className={row}>
            <span className="text-slate-500">ลูกค้า</span>
            <span className="text-right text-slate-800">
              {d.customers?.name ?? "-"} ({d.customers?.customer_code ?? "-"})
            </span>
          </div>
          <div className={row}>
            <span className="text-slate-500">เลขที่บิล</span>
            <span className="text-right text-slate-800">{d.bill_number ?? "-"}</span>
          </div>
          <div className={row}>
            <span className="text-slate-500">สินค้า</span>
            <span className="text-right text-slate-800">
              {d.product_description} x {d.quantity}
            </span>
          </div>
          <div className={row}>
            <span className="text-slate-500">วันที่จัดส่ง (กำหนด)</span>
            <span className="text-right text-slate-800">{formatDate(d.delivery_date)}</span>
          </div>
          <div className={row}>
            <span className="text-slate-500">เวลาที่จัดส่งสำเร็จ</span>
            <span className="text-right text-slate-800">
              {d.delivered_at ? formatDateTime(d.delivered_at) : "-"}
            </span>
          </div>
          <div className={row}>
            <span className="text-slate-500">หมายเหตุ</span>
            <span className="text-right text-slate-800">{d.note ?? "-"}</span>
          </div>
          <div className={row}>
            <span className="text-slate-500">สร้างเมื่อ</span>
            <span className="text-right text-slate-800">{formatDateTime(d.created_at)}</span>
          </div>
          <div className={row}>
            <span className="text-slate-500">สร้างโดย</span>
            <span className="text-right text-slate-800">
              {d.created_by ? (names.get(d.created_by) ?? "ไม่ทราบ") : "ไม่ระบุ"}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-semibold text-slate-800">ที่อยู่จัดส่ง</h2>
        {d.customer_addresses ? (
          <div className="space-y-2 text-sm text-slate-600">
            <p className="font-medium text-slate-800">{d.customer_addresses.label}</p>
            <p className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {d.customer_addresses.address_line}
            </p>
            <p className="flex gap-2">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {d.customer_addresses.contact_name ?? "-"}
            </p>
            <p className="flex gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {d.customer_addresses.contact_phone ?? "-"}
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">-</p>
        )}
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-2 font-semibold text-slate-800">ผู้รับผิดชอบการจัดส่ง</h2>
        {route ? (
          <div>
            <div className={row}>
              <span className="text-slate-500">รอบรถ</span>
              <span className="text-right text-slate-800">
                {route.route_name} ({formatDate(route.work_date)})
              </span>
            </div>
            <div className={row}>
              <span className="text-slate-500">คนขับ</span>
              <span className="text-right text-slate-800">
                {route.profiles?.full_name ?? (
                  <span className="text-amber-600">ยังไม่มอบหมาย</span>
                )}
              </span>
            </div>
            <div className={row}>
              <span className="text-slate-500">เบอร์โทรคนขับ</span>
              <span className="text-right text-slate-800">{route.profiles?.phone ?? "-"}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">ยังไม่ได้จัดเข้ารอบรถ</p>
        )}
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-800">ประวัติการเปลี่ยนสถานะ</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">ไม่มีประวัติ</p>
        ) : (
          <ol className="space-y-4 border-l-2 border-blue-100 pl-5">
            {logs.map((l, i) => (
              <li key={i} className="relative text-sm">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-blue-600" />
                <p className="font-medium text-slate-800">
                  {l.old_status
                    ? `${statusStyle[l.old_status].label} → ${statusStyle[l.new_status].label}`
                    : `สร้างรายการ (${statusStyle[l.new_status].label})`}
                </p>
                <p className="text-slate-500">
                  {formatDateTime(l.changed_at)} · โดย{" "}
                  {l.changed_by ? (names.get(l.changed_by) ?? "ไม่ทราบ") : "ระบบ"}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}