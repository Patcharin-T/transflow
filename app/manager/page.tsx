import { Package, Clock, Truck, CheckCircle2 } from "lucide-react";
import StatCard from "@/components/StatCard";
import { statusStyle, type DeliveryStatus } from "@/lib/deliveryStatus";

const recentDeliveries: {
  code: string;
  customer: string;
  date: string;
  status: DeliveryStatus;
}[] = [
  { code: "TF-0003", customer: "บริษัท ABC (สาขาชลบุรี)", date: "17 พ.ย. 2569", status: "in_transit" },
  { code: "TF-0002", customer: "ร้านสมใจ", date: "17 พ.ย. 2569", status: "assigned" },
  { code: "TF-0001", customer: "บริษัท ABC (สำนักงานใหญ่)", date: "15 พ.ย. 2569", status: "delivered" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="รายการทั้งหมด" value={12} icon={Package} iconStyle="bg-blue-100 text-blue-600" />
        <StatCard title="รอจัดส่ง" value={5} icon={Clock} iconStyle="bg-slate-100 text-slate-600" />
        <StatCard title="กำลังจัดส่ง" value={3} icon={Truck} iconStyle="bg-amber-100 text-amber-600" />
        <StatCard title="สำเร็จวันนี้" value={4} icon={CheckCircle2} iconStyle="bg-green-100 text-green-600" />
      </div>

      <div className="rounded-xl bg-white shadow-sm">
        <h2 className="border-b border-slate-100 px-5 py-4 font-semibold text-slate-800">
          รายการขนส่งล่าสุด
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">รหัส</th>
              <th className="px-5 py-3 font-medium">ลูกค้า</th>
              <th className="px-5 py-3 font-medium">วันที่จัดส่ง</th>
              <th className="px-5 py-3 font-medium">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {recentDeliveries.map((d) => (
              <tr key={d.code} className="border-t border-slate-100">
                <td className="px-5 py-3 font-medium text-slate-800">{d.code}</td>
                <td className="px-5 py-3 text-slate-600">{d.customer}</td>
                <td className="px-5 py-3 text-slate-600">{d.date}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[d.status].className}`}>
                    {statusStyle[d.status].label}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}