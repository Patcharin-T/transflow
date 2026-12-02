import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePin, hashPin } from "@/lib/pin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ออก PIN ใหม่ให้พนักงาน (เฉพาะหัวหน้าขนส่งที่ล็อกอินอยู่)
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "manager") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const pin = generatePin();
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("employees")
    .update({
      pin_hash: hashPin(pin),
      pin_issued_at: new Date().toISOString(),
      failed_attempts: 0,
      locked_until: null,
    })
    .eq("id", id)
    .eq("status", "active")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("issue pin failed:", error.message);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json(
      { error: "not_found", message: "ไม่พบพนักงาน หรือพนักงานไม่ได้อยู่ในสถานะทำงานอยู่" },
      { status: 404 }
    );
  }

  return NextResponse.json({ pin }, { headers: { "Cache-Control": "no-store" } });
}