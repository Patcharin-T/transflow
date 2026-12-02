"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil } from "lucide-react";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import { createClient } from "@/lib/supabase/client";
import {
  formatPhone,
  isValidPhone,
  normalizeEmployeeCode,
  normalizePhone,
} from "@/lib/employee";

type EmployeeData = {
  id: string;
  employee_code: string;
  full_name: string;
  phone: string;
  job_title: string | null;
};

export default function EmployeeFormModal({ employee }: { employee?: EmployeeData }) {
  const router = useRouter();
  const isEdit = !!employee;

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openModal() {
    setCode(employee?.employee_code ?? "");
    setName(employee?.full_name ?? "");
    setPhone(employee ? formatPhone(employee.phone) : "");
    setJobTitle(employee?.job_title ?? "");
    setError("");
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const employeeCode = normalizeEmployeeCode(code);
    const phoneDigits = normalizePhone(phone);

    if (!employeeCode) {
      setError("กรุณากรอกรหัสพนักงาน");
      return;
    }
    if (!isValidPhone(phoneDigits)) {
      setError("เบอร์โทรไม่ถูกต้อง (ตัวเลข 9-10 หลัก ขึ้นต้นด้วย 0)");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const payload = {
      employee_code: employeeCode,
      full_name: name.trim(),
      phone: phoneDigits,
      job_title: jobTitle.trim() || null,
    };

    const { error: dbError } = isEdit
      ? await supabase.from("employees").update(payload).eq("id", employee!.id)
      : await supabase.from("employees").insert(payload);

    setSaving(false);

    if (dbError) {
      setError(
        dbError.code === "23505"
          ? "รหัสพนักงานนี้ถูกใช้แล้ว"
          : "บันทึกไม่สำเร็จ: " + dbError.message
      );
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
          เพิ่มพนักงาน
        </button>
      )}

      {open && (
        <Modal title={isEdit ? "แก้ไขข้อมูลพนักงาน" : "เพิ่มพนักงานใหม่"} onClose={() => setOpen(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="รหัสพนักงาน" value={code} onChange={setCode} required placeholder="เช่น E003" />
            <FormField label="ชื่อ-นามสกุล" value={name} onChange={setName} required />
            <FormField label="เบอร์โทร" value={phone} onChange={setPhone} required placeholder="เช่น 081-234-5678" />
            <FormField label="ตำแหน่ง" value={jobTitle} onChange={setJobTitle} placeholder="เช่น เซลล์" />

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