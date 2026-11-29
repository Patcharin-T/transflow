import type { DeliveryStatus } from "@/lib/deliveryStatus";

export type Route = {
  id: string;
  route_name: string;
  work_date: string;
  description: string | null;
  driver_id: string | null;
  profiles: { full_name: string } | null;
  route_deliveries: {
    delivery_id: string;
    deliveries: { status: DeliveryStatus } | null;
  }[];
};