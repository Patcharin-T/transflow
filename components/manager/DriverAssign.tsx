"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  routeId: string;
  currentDriverId: string | null;
  drivers: { id: string; full_name: string }[];
  locked: boolean;
};

export default function DriverAssign({ routeId, currentDriverId, drivers, locked }: Props) {
  const router = useRouter();
  const [driverId, setDriverId] = useState(currentDriverId ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const unchanged = driverId === (currentDriverId ?? "");

  async function handleSave() {
    setSaving(true);
    setMessage(null);

    const supabase = createClient();
    const { error } = await supabase.rpc("assign_driver", {
      p_route_id: routeId,
      p_driver_id: driverId || null,
    });

    setSaving(false);

    if (error) {
      setMessage({ ok: false, text: error.message });
      return;
    }

    setMessage({ ok: true, text: "บันทึกการมอบหมายแล้ว" });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={driverId}
          onChange={(e) => setDriverId(e.target.value)}
          disabled={locked}
          className="h-10 min-w-56 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-600 disabled:bg-slate-100"
        >
          <option value="">— ยังไม่มอบหมาย —</option>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.full_name}
            </option>
          ))}
        </select>

        <button
          onClick={handleSave}
          disabled={saving || locked || unchanged}
          className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "กำลังบันทึก..." : "บันทึกการมอบหมาย"}
        </button>
      </div>

      {locked && (
        <p className="text-sm text-amber-700">
          รอบรถนี้เริ่มจัดส่งแล้ว จึงเปลี่ยนคนขับไม่ได้
        </p>
      )}

      {message && (
        <p className={`text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}