export type DeliveryStatus = "pending" | "assigned" | "in_transit" | "delivered";

export const statusStyle: Record<
  DeliveryStatus,
  { label: string; className: string }
> = {
  pending: { label: "รอจัดส่ง", className: "bg-slate-100 text-slate-700" },
  assigned: { label: "มอบหมายแล้ว", className: "bg-amber-100 text-amber-700" },
  in_transit: { label: "กำลังจัดส่ง", className: "bg-blue-100 text-blue-700" },
  delivered: { label: "จัดส่งสำเร็จ", className: "bg-green-100 text-green-700" },
};