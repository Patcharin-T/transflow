"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import Modal from "@/components/Modal";
import { createClient } from "@/lib/supabase/client";

type Props = {
  employee: { id: string; full_name: string; status: "active" | "resigned" };
};

export default function EmployeeActions({ employee }: Props) {
  const router = useRouter();
  const [pin, setPin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function issuePin() {
    if (
      !window.confirm(
        `ออก PIN ใหม่ให้ ${employee.full_name}? PIN เดิม (ถ้ามี) จะใช้ไม่ได้ทันที`
      )
    ) {
      return;
    }

    setBusy(true);
    const res = await fetch(`/api/employees/${employee.id}/pin`, { method: "POST" });
    setBusy(false);

    if (!res.ok) {
      alert("ออก PIN ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
      return;
    }

    const data = (await res.json()) as { pin: string };
    setPin(data.pin);
    router.refresh();
  }

  async function toggleStatus() {
    const next = employee.status === "active" ? "resigned" : "active";
    const text =
      next === "resigned"
        ? `เปลี่ยน ${employee.full_name} เป็น "ลาออก"? จะใช้บอตไม่ได้ทันที`
        : `เปลี่ยน ${employee.full_name} กลับเป็น "ทำงานอยู่"?`;
    if (!window.confirm(text)) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("employees")
      .update({ status: next })
      .eq("id", employee.id);

    if (error) {
      alert("เปลี่ยนสถานะไม่สำเร็จ: " + error.message);
      return;
    }
    router.refresh();
  }

  return (
    <>
      <div className="flex gap-2">
        {employee.status === "active" && (
          <button
            onClick={issuePin}
            disabled={busy}
            className="flex items-center gap-1 rounded-lg border border-blue-300 px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-60"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {busy ? "กำลังออก..." : "ออก PIN"}
          </button>
        )}
        <button
          onClick={toggleStatus}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
        >
          {employee.status === "active" ? "ลาออก" : "กลับมาทำงาน"}
        </button>
      </div>

      {pin && (
        <Modal title={`PIN ของ ${employee.full_name}`} onClose={() => setPin(null)}>
          <div className="space-y-4">
            <p className="rounded-xl bg-blue-50 py-4 text-center text-3xl font-bold tracking-[0.3em] text-blue-800">
              {pin}
            </p>
            <p className="text-sm text-slate-600">
              แจ้ง PIN นี้ให้พนักงานด้วยตัวเอง ระบบเก็บเฉพาะค่าแฮช
              <span className="font-medium text-red-600"> จะไม่แสดงอีก </span>
              ถ้าลืมต้องออกใหม่
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setPin(null)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                รับทราบ ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}