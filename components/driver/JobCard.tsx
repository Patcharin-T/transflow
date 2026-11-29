import { MapPin, Phone, User } from "lucide-react";
import { statusStyle, type DeliveryStatus } from "@/lib/deliveryStatus";
import StatusButton from "@/components/driver/StatusButton";

type JobCardProps = {
  id: string;
  code: string;
  customer: string;
  address: string;
  contactName: string;
  contactPhone: string;
  product: string;
  quantity: number;
  note?: string | null;
  status: DeliveryStatus;
};

export default function JobCard(props: JobCardProps) {
  const style = statusStyle[props.status];

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-800">{props.code}</span>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${style.className}`}>
          {style.label}
        </span>
      </div>

      <p className="mt-2 font-medium text-slate-800">{props.customer}</p>

      <div className="mt-3 space-y-2 text-sm text-slate-600">
        <p className="flex gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          {props.address}
        </p>
        <p className="flex gap-2">
          <User className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          {props.contactName}
        </p>
        {props.contactPhone !== "-" ? (
          <a
            href={`tel:${props.contactPhone}`}
            className="flex gap-2 font-medium text-blue-700"
          >
            <Phone className="mt-0.5 h-4 w-4 shrink-0" />
            {props.contactPhone}
          </a>
        ) : (
          <p className="flex gap-2">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />-
          </p>
        )}
      </div>

      <p className="mt-3 text-sm text-slate-500">
        สินค้า: {props.product} x {props.quantity}
      </p>
      {props.note && (
        <p className="mt-1 text-sm text-slate-500">หมายเหตุ: {props.note}</p>
      )}

      <StatusButton deliveryId={props.id} status={props.status} />
    </div>
  );
}