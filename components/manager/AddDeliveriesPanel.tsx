"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";

export type AvailableDelivery = {
  id: string;
  delivery_code: string;
  product_description: string;
  quantity: number;
  delivery_date: string;
  customer_name: string;
  address_label: string;
};

type Props = {
  routeId: string;
  workDate: string;
  items: AvailableDelivery[];
};

export default function AddDeliveriesPanel({ routeId, workDate, items }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleAdd() {
    if (selected.length === 0) return;
    setSaving(true);
    setError("");

    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("add_deliveries_to_route", {
      p_route_id: routeId,
      p_delivery_ids: selected,
    });

    setSaving(false);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    setSelected([]);
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        ไม่มีรายการขนส่งที่รอจัดเข้ารอบ (รายการต้องมีสถานะรอจัดส่งและยังไม่อยู่ในรอบใด)
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {items.map((it) => (
          <li key={it.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-blue-50">
              <input
                type="checkbox"
                checked={selected.includes(it.id)}
                onChange={() => toggle(it.id)}
              />
              <div className="flex-1">
                <p className="font-medium text-slate-800">
                  {it.delivery_code} · {it.customer_name}
                  <span className="font-normal text-slate-500"> ({it.address_label})</span>
                </p>
                <p className="text-slate-500">
                  {it.product_description} x {it.quantity} · จัดส่ง {formatDate(it.delivery_date)}
                </p>
              </div>
              {it.delivery_date === workDate && (
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                  ตรงวันที่รอบ
                </span>
              )}
            </label>
          </li>
        ))}
      </ul>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      <button
        onClick={handleAdd}
        disabled={saving || selected.length === 0}
        className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? "กำลังเพิ่ม..." : `เพิ่มเข้ารอบ (${selected.length})`}
      </button>
    </div>
  );
}