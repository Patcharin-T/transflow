"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  routeId: string;
  deliveryId: string;
  deliveryCode: string;
};

export default function RemoveFromRouteButton({ routeId, deliveryId, deliveryCode }: Props) {
  const router = useRouter();

  async function handleRemove() {
    if (!window.confirm(`นำ ${deliveryCode} ออกจากรอบรถนี้?`)) return;

    const supabase = createClient();
    const { error } = await supabase.rpc("remove_delivery_from_route", {
      p_route_id: routeId,
      p_delivery_id: deliveryId,
    });

    if (error) {
      alert(error.message);
      return;
    }

    router.refresh();
  }

  return (
    <button
      onClick={handleRemove}
      className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
    >
      <X className="h-3.5 w-3.5" />
      นำออก
    </button>
  );
}