"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import { createClient } from "@/lib/supabase/client";

type CustomerData = {
  id: string;
  customer_code: string;
  name: string;
  phone: string | null;
  description: string | null;
};

type SavedCustomer = {
  id: string;
  customer_code: string;
  name: string;
};

type Props = {
  customer?: CustomerData;
  onSaved?: (customer: SavedCustomer) => void;
};

export default function CustomerFormModal({ customer, onSaved }: Props) {
  const router = useRouter();
  const isEdit = !!customer;

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openModal() {
    setCode(customer?.customer_code ?? "");
    setName(customer?.name ?? "");
    setPhone(customer?.phone ?? "");
    setDescription(customer?.description ?? "");
    setError("");
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const supabase = createClient();

    const trimmedCode = code.trim();
    const payload = {
      name: name.trim(),
      phone: phone.trim() || null,
      description: description.trim() || null,
    };

    // ข้อมูลสำหรับเพิ่มลูกค้าใหม่: ใส่รหัสเฉพาะเมื่อกรอกมา
    // ถ้าเว้นว่าง ฐานข้อมูลจะสร้างรหัสให้เอง
    const insertData: Record<string, string | null> = { ...payload };
    if (trimmedCode) insertData.customer_code = trimmedCode;

    const { data: saved, error: dbError } = isEdit
      ? await supabase
          .from("customers")
          .update({ ...payload, customer_code: trimmedCode })
          .eq("id", customer!.id)
          .select("id, customer_code, name")
          .single()
      : await supabase
          .from("customers")
          .insert(insertData)
          .select("id, customer_code, name")
          .single();

    setSaving(false);

    if (dbError) {
      setError(
        dbError.code === "23505"
          ? "รหัสลูกค้านี้ถูกใช้แล้ว"
          : "บันทึกไม่สำเร็จ: " + dbError.message
      );
      return;
    }

    setOpen(false);
    if (saved) onSaved?.(saved);
    router.refresh();
  }

  return (
    <>
      {isEdit ? (
        <button
          onClick={openModal}
          className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
        >
          <Pencil className="h-3.5 w-3.5" />
          แก้ไขลูกค้า
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className="flex h-10 items-center gap-1 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          เพิ่มลูกค้าใหม่
        </button>
      )}

      {open && (
        <Modal
          title={isEdit ? "แก้ไขข้อมูลลูกค้า" : "เพิ่มลูกค้าใหม่"}
          onClose={() => setOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              label="รหัสลูกค้า"
              value={code}
              onChange={setCode}
              required={isEdit}
              placeholder={isEdit ? "" : "เว้นว่างเพื่อให้ระบบสร้างให้อัตโนมัติ"}
            />
            <FormField label="ชื่อลูกค้า" value={name} onChange={setName} required />
            <FormField label="เบอร์โทร" value={phone} onChange={setPhone} />
            <FormField label="รายละเอียด" value={description} onChange={setDescription} multiline />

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