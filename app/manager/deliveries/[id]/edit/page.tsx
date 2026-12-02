import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import DeliveryForm from "@/components/manager/DeliveryForm";
import { createClient } from "@/lib/supabase/server";
import type { DeliveryStatus } from "@/lib/deliveryStatus";

type EditRow = {
  id: string;
  delivery_code: string;
  bill_number: string | null;
  address_id: string;
  product_description: string;
  quantity: number;
  delivery_date: string;
  note: string | null;
  status: DeliveryStatus;
  customers: { id: string; customer_code: string; name: string } | null;
};

export default async function EditDeliveryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("deliveries")
    .select(
      "id, delivery_code, bill_number, address_id, product_description, quantity, delivery_date, note, status, customers(id, customer_code, name)"
    )
    .eq("id", id)
    .maybeSingle();

  const d = data as unknown as EditRow | null;
  if (!d || !d.customers) notFound();

  const editable = d.status === "pending" || d.status === "assigned";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/manager/deliveries"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับไปรายการขนส่ง
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">
          แก้ไขรายการขนส่ง {d.delivery_code}
        </h1>
      </div>

      {editable ? (
        <DeliveryForm
          delivery={{
            id: d.id,
            customer: d.customers,
            address_id: d.address_id,
            bill_number: d.bill_number,
            product_description: d.product_description,
            quantity: d.quantity,
            delivery_date: d.delivery_date,
            note: d.note,
          }}
        />
      ) : (
        <p className="rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
          รายการนี้อยู่ในสถานะกำลังจัดส่งหรือจัดส่งสำเร็จแล้ว จึงแก้ไขไม่ได้
        </p>
      )}
    </div>
  );
}