import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { formatPhone } from "@/lib/employee";
import type { Employee } from "@/types/employee";
import EmployeeFormModal from "@/components/manager/EmployeeFormModal";
import EmployeeActions from "@/components/manager/EmployeeActions";

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const keyword = (q ?? "").replace(/[,()%*]/g, "").trim();

  const supabase = await createClient();

  // เลือกเฉพาะคอลัมน์ที่จำเป็น (ไม่ดึง pin_hash มาหน้าเว็บ)
  let query = supabase
    .from("employees")
    .select("id, employee_code, full_name, phone, job_title, status, pin_issued_at, locked_until")
    .order("employee_code");

  if (keyword) {
    query = query.or(`full_name.ilike.%${keyword}%,employee_code.ilike.%${keyword}%`);
  }

  const { data, error } = await query;
  const employees = (data ?? []) as Employee[];
  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">พนักงาน</h1>

        <div className="flex flex-wrap gap-2">
          <form className="flex gap-2">
            <input
              name="q"
              defaultValue={keyword}
              placeholder="ค้นหาด้วยรหัสหรือชื่อ"
              className="h-10 w-56 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              className="flex h-10 items-center gap-1 rounded-lg border border-blue-600 px-4 text-sm font-medium text-blue-700 hover:bg-blue-50"
            >
              <Search className="h-4 w-4" />
              ค้นหา
            </button>
          </form>
          <EmployeeFormModal />
        </div>
      </div>

      <p className="text-sm text-slate-500">
        พนักงานที่มี PIN และสถานะ “ทำงานอยู่” เท่านั้นที่ยืนยันตัวตนใช้บอตได้
      </p>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
          โหลดข้อมูลไม่สำเร็จ: {error.message}
        </p>
      )}

      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">รหัส</th>
              <th className="px-5 py-3 font-medium">ชื่อ / ตำแหน่ง</th>
              <th className="px-5 py-3 font-medium">เบอร์โทร</th>
              <th className="px-5 py-3 font-medium">สถานะ</th>
              <th className="px-5 py-3 font-medium">PIN</th>
              <th className="px-5 py-3 font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 && !error && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                  ไม่พบข้อมูลพนักงาน
                </td>
              </tr>
            )}
            {employees.map((e) => {
              const locked = e.locked_until && new Date(e.locked_until) > now;
              return (
                <tr key={e.id} className="border-t border-slate-100 align-top">
                  <td className="px-5 py-3 font-medium text-slate-800">{e.employee_code}</td>
                  <td className="px-5 py-3">
                    <p className="text-slate-800">{e.full_name}</p>
                    <p className="text-xs text-slate-500">{e.job_title ?? "-"}</p>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{formatPhone(e.phone)}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        e.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {e.status === "active" ? "ทำงานอยู่" : "ลาออก"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs">
                    {e.pin_issued_at ? (
                      <span className="text-slate-600">
                        ออกแล้ว {formatDateTime(e.pin_issued_at)}
                      </span>
                    ) : (
                      <span className="text-amber-600">ยังไม่ออก PIN</span>
                    )}
                    {locked && (
                      <p className="mt-1 font-medium text-red-600">ถูกล็อกชั่วคราว</p>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-2">
                      <EmployeeFormModal
                        employee={{
                          id: e.id,
                          employee_code: e.employee_code,
                          full_name: e.full_name,
                          phone: e.phone,
                          job_title: e.job_title,
                        }}
                      />
                      <EmployeeActions
                        employee={{ id: e.id, full_name: e.full_name, status: e.status }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}