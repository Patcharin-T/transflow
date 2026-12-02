import type { DeliveryStatus } from "@/lib/deliveryStatus";

type RouteLink = {
  routes: {
    route_name: string;
    profiles: { full_name: string } | null;
  } | null;
};

export type Delivery = {
  id: string;
  delivery_code: string;
  bill_number: string | null;
  product_description: string;
  quantity: number;
  delivery_date: string;
  note: string | null;
  status: DeliveryStatus;
  delivered_at: string | null;
  customers: { customer_code: string; name: string } | null;
  customer_addresses: { label: string } | null;
  // ความสัมพันธ์แบบ 1:1 อาจได้ออบเจกต์หรืออาร์เรย์ จึงรองรับทั้งสองแบบ
  route_deliveries: RouteLink | RouteLink[] | null;
};