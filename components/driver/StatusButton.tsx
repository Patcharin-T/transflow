"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { DeliveryStatus } from "@/lib/deliveryStatus";
import CompleteDeliveryButton from "@/components/driver/CompleteDeliveryButton";

type Props = {
  deliveryId: string;
  status: DeliveryStatus;
};

export default function StatusButton({ deliveryId, status }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // กำลังจัดส่ง: ปุ่มสำเร็จต้องถ่ายรูปก่อน
  if (status === "in_transit") {
    return <CompleteDeliveryButton deliveryId={deliveryId} />;
  }

  // สถานะอื่นที่ไม่ใช่ "มอบหมายแล้ว" ไม่มีปุ่ม
  if (status !== "assigned") return null;

  async function handleStart() {
    if (!window.confirm("ยืนยันเริ่มจัดส่งงานนี้?")) return;

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("driver_update_status", {
      p_delivery_id: deliveryId,
      p_new_status: "in_transit",
    });
    setLoading(false);

    if (error) {
      alert("อัปเดตสถานะไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
      return;
    }

    router.refresh();
  }

  return (
    <button
      onClick={handleStart}
      disabled={loading}
      className="mt-4 h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white active:bg-blue-700 disabled:opacity-60"
    >
      {loading ? "กำลังบันทึก..." : "เริ่มจัดส่ง"}
    </button>
  );
}