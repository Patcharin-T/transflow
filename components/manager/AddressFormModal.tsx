"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import { createClient } from "@/lib/supabase/client";
import type { CustomerAddress } from "@/types/customer";

type Props = {
  customerId: string;
  address?: CustomerAddress;
  onSaved?: (addressId: string) => void;
};

export default function AddressFormModal({ customerId, address, onSaved }: Props) {
  const router = useRouter();
  const isEdit = !!address;

  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openModal() {
    setLabel(address?.label ?? "");
    setAddressLine(address?.address_line ?? "");
    setContactName(address?.contact_name ?? "");
    setContactPhone(address?.contact_phone ?? "");
    setError("");
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const supabase = createClient();
    const payload = {
      label: label.trim(),
      address_line: addressLine.trim(),
      contact_name: contactName.trim() || null,
      contact_phone: contactPhone.trim() || null,
    };

    const { data: saved, error: dbError } = isEdit
      ? await supabase
          .from("customer_addresses")
          .update(payload)
          .eq("id", address!.id)
          .select("id")
          .single()
      : await supabase
          .from("customer_addresses")
          .insert({ ...payload, customer_id: customerId })
          .select("id")
          .single();

    setSaving(false);

    if (dbError) {
      setError("บันทึกไม่สำเร็จ: " + dbError.message);
      return;
    }

    setOpen(false);
    if (saved) onSaved?.(saved.id);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
      >
        {isEdit ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        {isEdit ? "แก้ไข" : "เพิ่มที่อยู่"}
      </button>

      {open && (
        <Modal title={isEdit ? "แก้ไขที่อยู่" : "เพิ่มที่อยู่ใหม่"} onClose={() => setOpen(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="ชื่อสถานที่" value={label} onChange={setLabel} required placeholder="เช่น สำนักงานใหญ่, สาขาชลบุรี" />
            <FormField label="ที่อยู่" value={addressLine} onChange={setAddressLine} required multiline />
            <FormField label="ชื่อผู้ติดต่อ" value={contactName} onChange={setContactName} />
            <FormField label="เบอร์โทรผู้ติดต่อ" value={contactPhone} onChange={setContactPhone} />

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}