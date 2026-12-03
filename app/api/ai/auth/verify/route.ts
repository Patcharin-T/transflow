import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkApiKey, badRequest, hashToken, serverError } from "@/lib/ai-api";
import { hashPin, verifyPin } from "@/lib/pin";
import {
  isValidPhone,
  normalizeEmployeeCode,
  normalizePhone,
} from "@/lib/employee";

const SESSION_HOURS = 8;

const FAIL_MESSAGE =
  "ข้อมูลไม่ตรงกับระบบ หรือถูกล็อกชั่วคราว (กรอกผิดครบ 3 ครั้ง) กรุณาติดต่อหัวหน้าขนส่ง";

// ใช้ตรวจ PIN หลอกเมื่อไม่พบรหัสพนักงาน เพื่อให้ใช้เวลาตอบใกล้เคียงกัน
const DUMMY_HASH = hashPin("000000");

type ReservedEmployee = {
  id: string;
  full_name: string;
  phone: string;
  status: "active" | "resigned";
  pin_hash: string | null;
};

const fail = () => NextResponse.json({ ok: false, message: FAIL_MESSAGE });

export async function POST(request: Request) {
  const denied = checkApiKey(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    console.warn("verify bad_request: body is not valid JSON");
    return badRequest("ต้องส่งข้อมูลเป็น JSON");
  }

  const b = (body ?? {}) as Record<string, unknown>;
  const code = normalizeEmployeeCode(String(b.employee_code ?? ""));
  const phone = normalizePhone(String(b.phone ?? ""));
  // PIN เป็นตัวเลขล้วน: ตัดช่องว่าง ขีด และอักขระอื่นออก
  // ถ้าส่งมาเป็นตัวเลข เลข 0 นำหน้าอาจหาย จึงเติมให้ครบ 6 หลัก
  const pin =
    typeof b.pin === "number"
      ? String(b.pin).padStart(6, "0")
      : String(b.pin ?? "").replace(/\D/g, "");

  // รูปแบบไม่ถูกต้อง: แจ้งให้แก้ และไม่นับเป็นการลอง
  if (!code || code.length > 30 || !isValidPhone(phone) || !/^\d{6}$/.test(pin)) {
    // บันทึกเฉพาะ "รูปร่าง" ของข้อมูล ไม่บันทึกค่าจริง
    console.warn("verify bad_format", {
      keys: Object.keys(b),
      codeLen: code.length,
      phoneValid: isValidPhone(phone),
      pinLen: pin.length,
      unreplacedVariables: JSON.stringify(b).includes("<<"),
    });
    return NextResponse.json({
      ok: false,
      message: "กรุณาระบุรหัสพนักงาน เบอร์โทร (ตัวเลข 9-10 หลัก) และ PIN (ตัวเลข 6 หลัก)",
    });
  }

  const supabase = createAdminClient();

  // จองสิทธิ์ลอง 1 ครั้งก่อน (ถ้าถูกล็อกหรือไม่พบรหัส จะไม่ได้แถวกลับมา)
  const { data: reserved, error } = await supabase.rpc("reserve_login_attempt", {
    p_code: code,
  });
  if (error) {
    console.error("reserve attempt failed:", error.message);
    return serverError();
  }

  const emp = ((reserved ?? []) as ReservedEmployee[])[0];
  if (!emp) {
    verifyPin(pin, DUMMY_HASH);
    console.warn("verify failed: not_found_or_locked", code);
    return fail();
  }

  const phoneOk = emp.phone === phone;
  const pinOk = emp.pin_hash ? verifyPin(pin, emp.pin_hash) : false;
  if (emp.status !== "active" || !phoneOk || !pinOk) {
    const reason =
      emp.status !== "active"
        ? "inactive"
        : !phoneOk
          ? "phone_mismatch"
          : !emp.pin_hash
            ? "no_pin"
            : "pin_mismatch";
    console.warn("verify failed:", reason, code);
    return fail();
  }

  // ผ่าน: ออกโทเคนใหม่ (แทนที่โทเคนเก่าของคนนี้) และล้างตัวนับการลองผิด
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600 * 1000);

  await supabase.from("employee_sessions").delete().eq("employee_id", emp.id);

  const { error: insertError } = await supabase.from("employee_sessions").insert({
    employee_id: emp.id,
    token_hash: hashToken(token),
    expires_at: expiresAt.toISOString(),
  });
  if (insertError) {
    console.error("create session failed:", insertError.message);
    return serverError();
  }

  await supabase
    .from("employees")
    .update({ failed_attempts: 0, locked_until: null })
    .eq("id", emp.id);

  console.info("verify ok", code);

  return NextResponse.json(
    {
      ok: true,
      session_token: token,
      employee_name: emp.full_name,
      expires_in_hours: SESSION_HOURS,
      message: "ยืนยันตัวตนสำเร็จ",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}