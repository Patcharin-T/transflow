"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import { createClient } from "@/lib/supabase/client";

type RouteData = {
  id: string;
  route_name: string;
  work_date: string;
  description: string | null;
};

type Props = {
  route?: RouteData;
  defaultDate: string;
};

export default function RouteFormModal({ route, defaultDate }: Props) {
  const router = useRouter();
  const isEdit = !!route;

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openModal() {
    setName(route?.route_name ?? "");
    setDate(route?.work_date ?? defaultDate);
    setDescription(route?.description ?? "");
    setError("");
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const supabase = createClient();
    const payload = {
      route_name: name.trim(),
      work_date: date,
      description: description.trim() || null,
    };

    const { error: dbError } = isEdit
      ? await supabase.from("routes").update(payload).eq("id", route!.id)
      : await supabase.from("routes").insert(payload);

    setSaving(false);

    if (dbError) {
      setError("บันทึกไม่สำเร็จ: " + dbError.message);
      return;
    }

    setOpen(false);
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
          แก้ไข
        </button>
      ) : (
        <button
          onClick={openModal}
          className="flex h-10 items-center gap-1 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          สร้างรอบรถ
        </button>
      )}

      {open && (
        <Modal title={isEdit ? "แก้ไขรอบรถ" : "สร้างรอบรถใหม่"} onClose={() => setOpen(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              label="ชื่อรอบรถ"
              value={name}
              onChange={setName}
              required
              placeholder="เช่น รอบเช้า สายชลบุรี"
            />

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                วันที่ปฏิบัติงาน<span className="text-red-500"> *</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>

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