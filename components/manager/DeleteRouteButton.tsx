"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function DeleteRouteButton({
  routeId,
  routeName,
}: {
  routeId: string;
  routeName: string;
}) {
  const router = useRouter();

  async function handleDelete() {
    if (
      !window.confirm(
        `ลบรอบรถ "${routeName}"? รายการขนส่งในรอบนี้จะกลับไปเป็นสถานะรอจัดส่ง`
      )
    ) {
      return;
    }

    const supabase = createClient();
    // เรียกฟังก์ชัน delete_route ในฐานข้อมูล
    const { error } = await supabase.rpc("delete_route", { p_route_id: routeId });

    if (error) {
      alert(error.message);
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