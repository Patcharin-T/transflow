"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FormField from "@/components/FormField";
import CustomerAddressPicker, {
  type PickedCustomer,
} from "@/components/manager/CustomerAddressPicker";
import { createClient } from "@/lib/supabase/client";
import { normalizeBill } from "@/lib/bill";

export type DeliveryInitial = {
  id: string;
  customer: PickedCustomer;
  address_id: string;
  bill_number: string | null;
  product_description: string;
  quantity: number;
  delivery_date: string;
  note: string | null;
};

type Props = {
  userId?: string | null;
  defaultDate?: string;
  delivery?: DeliveryInitial; // ถ้าส่งมา = โหมดแก้ไข
};

export default function DeliveryForm({ userId, defaultDate, delivery }: Props) {
  const router = useRouter();
  const isEdit = !!delivery;

  const [customer, setCustomer] = useState<PickedCustomer | null>(delivery?.customer ?? null);
  const [addressId, setAddressId] = useState<string | null>(delivery?.address_id ?? null);
  const [billNumber, setBillNumber] = useState(delivery?.bill_number ?? "");
  const [product, setProduct] = useState(delivery?.product_description ?? "");
  const [quantity, setQuantity] = useState(String(delivery?.quantity ?? 1));
  const [date, setDate] = useState(delivery?.delivery_date ?? defaultDate ?? "");
  const [note, setNote] = useState(delivery?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!customer || !addressId) {
      setError("กรุณาเลือกลูกค้าและที่อยู่จัดส่งในส่วนที่ 1");
      return;
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      setError("จำนวนต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป");
      return;
    }

    const bill = normalizeBill(billNumber);
    if (bill.length > 50) {
      setError("เลขที่บิลต้องไม่เกิน 50 ตัวอักษร");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const payload = {
      customer_id: customer.id,
      address_id: addressId,
      bill_number: bill || null,
      product_description: product.trim(),
      quantity: qty,
      delivery_date: date,
      note: note.trim() || null,
    };

    if (isEdit) {
      const { data, error: dbError } = await supabase
        .from("deliveries")
        .update(payload)
        .eq("id", delivery!.id)
        .select("id");

      if (dbError) {
        setError("บันทึกไม่สำเร็จ: " + dbError.message);
        setSaving(false);
        return;
      }
      // ถูกสิทธิ์ (RLS) ปฏิเสธ จะไม่มี error แต่ไม่มีแถวถูกแก้
      if (!data || data.length === 0) {
        setError("แก้ไขไม่ได้ รายการนี้อยู่ในสถานะที่ไม่อนุญาตให้แก้ไข");
        setSaving(false);
        return;
      }
    } else {
      const { error: dbError } = await supabase
        .from("deliveries")
        .insert({ ...payload, created_by: userId ?? null });

      if (dbError) {
        setError("บันทึกไม่สำเร็จ: " + dbError.message);
        setSaving(false);
        return;
      }
    }

    router.push("/manager/deliveries");
    router.refresh();
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600";

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-800">1. ลูกค้าและที่อยู่จัดส่ง</h2>
        <CustomerAddressPicker
          customer={customer}
          addressId={addressId}
          onCustomerChange={setCustomer}
          onAddressChange={setAddressId}
        />
      </section>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">2. รายละเอียดสินค้า</h2>

        <FormField
          label="เลขที่บิล"
          value={billNumber}
          onChange={setBillNumber}
          required={!isEdit}
          placeholder="เช่น INV-1001"
        />

        <FormField label="รายละเอียดสินค้า" value={product} onChange={setProduct} required />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              จำนวน<span className="text-red-500"> *</span>
            </label>
            <input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              วันที่จัดส่ง<span className="text-red-500"> *</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <FormField label="หมายเหตุ" value={note} onChange={setNote} multiline />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "บันทึกรายการขนส่ง"}
          </button>
        </div>
      </form>
    </div>
  );
}