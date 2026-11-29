"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type DeleteButtonProps = {
  table: "customers" | "customer_addresses" | "deliveries";
  id: string;
  confirmText: string;
};

export default function DeleteButton({ table, id, confirmText }: DeleteButtonProps) {
  const router = useRouter();

  async function handleDelete() {
    if (!window.confirm(confirmText)) return;

    const supabase = createClient();
    const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");

    if (error) {
      // 23503 = ถูกอ้างอิงโดยข้อมูลอื่น (Foreign Key)
      alert(
        error.code === "23503"
          ? "ลบไม่ได้ เพราะมีรายการขนส่งที่เกี่ยวข้องอยู่"
          : "ลบไม่สำเร็จ: " + error.message
      );
      return;
    }

    // ถูกสิทธิ์ (RLS) ปฏิเสธ จะไม่มี error แต่ไม่มีแถวถูกลบ
    if (!data || data.length === 0) {
      alert("ลบไม่ได้ รายการนี้ไม่อยู่ในสถานะที่อนุญาตให้ลบ");
      return;
    }

    router.refresh();
  }

  return (
    <button
      onClick={handleDelete}
      className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
    >
      <Trash2 className="h-3.5 w-3.5" />
      ลบ
    </button>
  );
}