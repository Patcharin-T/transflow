import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import JobCard from "@/components/driver/JobCard";
import type { DeliveryStatus } from "@/lib/deliveryStatus";

type Job = {
  id: string;
  delivery_code: string;
  product_description: string;
  quantity: number;
  note: string | null;
  status: DeliveryStatus;
  customers: { name: string } | null;
  customer_addresses: {
    label: string;
    address_line: string;
    contact_name: string | null;
    contact_phone: string | null;
  } | null;
};

type DriverRoute = {
  id: string;
  route_name: string;
  work_date: string;
  description: string | null;
  route_deliveries: { deliveries: Job | null }[];
};

export default async function DriverHomePage() {
  const profile = await getCurrentProfile();
  if (!profile) return null;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("routes")
    .select(
      "id, route_name, work_date, description, route_deliveries(deliveries(id, delivery_code, product_description, quantity, note, status, customers(name), customer_addresses(label, address_line, contact_name, contact_phone)))"
    )
    .eq("driver_id", profile.id)
    .order("work_date");

  const routes = ((data ?? []) as unknown as DriverRoute[])
    .map((r) => {
      const jobs = r.route_deliveries
        .map((x) => x.deliveries)
        .filter((d): d is Job => d !== null);

      const activeJobs = jobs
        .filter((j) => j.status === "assigned" || j.status === "in_transit")
        // งานที่กำลังส่งอยู่ขึ้นก่อน
        .sort(
          (a, b) =>
            (a.status === b.status ? 0 : a.status === "in_transit" ? -1 : 1) ||
            a.delivery_code.localeCompare(b.delivery_code)
        );

      return {
        ...r,
        activeJobs,
        total: jobs.length,
        done: jobs.filter((j) => j.status === "delivered").length,
      };
    })
    .filter((r) => r.activeJobs.length > 0);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-800">งานของฉัน</h1>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง
        </p>
      )}

      {routes.length === 0 && !error && (
        <div className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow-sm">
          ยังไม่มีงานที่ได้รับมอบหมาย
        </div>
      )}

      {routes.map((r) => (
        <section key={r.id} className="space-y-3">
          <div>
            <p className="font-semibold text-slate-800">{r.route_name}</p>
            <p className="text-sm text-slate-500">
              {formatDate(r.work_date)} · สำเร็จแล้ว {r.done}/{r.total}
            </p>
          </div>

          {r.activeJobs.map((j) => (
            <JobCard
              key={j.id}
              id={j.id}
              code={j.delivery_code}
              customer={
                (j.customers?.name ?? "-") +
                (j.customer_addresses ? ` (${j.customer_addresses.label})` : "")
              }
              address={j.customer_addresses?.address_line ?? "-"}
              contactName={j.customer_addresses?.contact_name ?? "-"}
              contactPhone={j.customer_addresses?.contact_phone ?? "-"}
              product={j.product_description}
              quantity={j.quantity}
              note={j.note}
              status={j.status}
            />
          ))}
        </section>
      ))}
    </div>
  );
}