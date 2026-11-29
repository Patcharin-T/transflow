import { Search, MapPin, User, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Customer } from "@/types/customer";
import CustomerFormModal from "@/components/manager/CustomerFormModal";
import AddressFormModal from "@/components/manager/AddressFormModal";
import DeleteButton from "@/components/manager/DeleteButton";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const keyword = (q ?? "").replace(/[,()%*]/g, "").trim();

  const supabase = await createClient();

  let query = supabase
    .from("customers")
    .select(
      "id, customer_code, name, phone, description, customer_addresses(id, label, address_line, contact_name, contact_phone)"
    )
    .order("customer_code")
    .order("created_at", { referencedTable: "customer_addresses" });

  if (keyword) {
    query = query.or(`name.ilike.%${keyword}%,customer_code.ilike.%${keyword}%`);
  }

  const { data, error } = await query;
  const customers = (data ?? []) as Customer[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">ข้อมูลลูกค้า</h1>

        <div className="flex flex-wrap gap-2">
          <form className="flex gap-2">
            <input
              name="q"
              defaultValue={keyword}
              placeholder="ค้นหาด้วยรหัสหรือชื่อลูกค้า"
              className="h-10 w-64 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              className="flex h-10 items-center gap-1 rounded-lg border border-blue-600 px-4 text-sm font-medium text-blue-700 hover:bg-blue-50"
            >
              <Search className="h-4 w-4" />
              ค้นหา
            </button>
          </form>
          <CustomerFormModal />
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          โหลดข้อมูลไม่สำเร็จ: {error.message}
        </p>
      )}

      <p className="text-sm text-slate-500">พบลูกค้า {customers.length} ราย</p>

      {customers.length === 0 && !error ? (
        <div className="rounded-xl bg-white p-10 text-center text-slate-500 shadow-sm">
          ไม่พบข้อมูลลูกค้า
        </div>
      ) : (
        <div className="space-y-3">
          {customers.map((c) => (
            <details key={c.id} className="rounded-xl bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 [&::-webkit-details-marker]:hidden">
                <div>
                  <p className="font-semibold text-slate-800">{c.name}</p>
                  <p className="text-sm text-slate-500">
                    {c.customer_code} · {c.phone ?? "-"}
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                  {c.customer_addresses.length} ที่อยู่
                </span>
              </summary>

              <div className="space-y-3 border-t border-slate-100 px-5 py-4">
                {c.description && (
                  <p className="text-sm text-slate-500">{c.description}</p>
                )}

                <div className="flex flex-wrap gap-2">
                  <CustomerFormModal customer={c} />
                  <AddressFormModal customerId={c.id} />
                  <DeleteButton
                    table="customers"
                    id={c.id}
                    confirmText={`ลบลูกค้า ${c.name} และที่อยู่ทั้งหมด?`}
                  />
                </div>

                {c.customer_addresses.length === 0 && (
                  <p className="text-sm text-slate-400">ยังไม่มีที่อยู่</p>
                )}

                {c.customer_addresses.map((a) => (
                  <div key={a.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                    <p className="font-medium text-slate-800">{a.label}</p>
                    <p className="mt-1 flex gap-2 text-slate-600">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      {a.address_line}
                    </p>
                    <p className="mt-1 flex gap-2 text-slate-600">
                      <User className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      {a.contact_name ?? "-"}
                    </p>
                    <p className="mt-1 flex gap-2 text-slate-600">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      {a.contact_phone ?? "-"}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <AddressFormModal customerId={c.id} address={a} />
                      <DeleteButton
                        table="customer_addresses"
                        id={a.id}
                        confirmText={`ลบที่อยู่ "${a.label}"?`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}