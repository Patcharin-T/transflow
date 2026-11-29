import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import DeliveryForm from "@/components/manager/DeliveryForm";
import { getCurrentProfile } from "@/lib/auth";

export default async function NewDeliveryPage() {
  const profile = await getCurrentProfile();
  // วันที่วันนี้ตามเวลาไทย รูปแบบ YYYY-MM-DD
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/manager/deliveries"
          className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับไปรายการขนส่ง
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">เพิ่มรายการขนส่ง</h1>
      </div>

      <DeliveryForm userId={profile?.id ?? null} defaultDate={today} />
    </div>
  );
}