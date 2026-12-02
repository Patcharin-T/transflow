import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DELIVERY_SELECT,
  checkApiKey,
  checkSession,
  badRequest,
  serverError,
  toItem,
  type DeliveryRow,
} from "@/lib/ai-api";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ deliveryId: string }> }
) {
  const denied = checkApiKey(request);
  if (denied) return denied;

  const noSession = await checkSession(request);
  if (noSession) return noSession;

  const { deliveryId } = await params;
  const code = deliveryId.trim().toUpperCase();
  if (!/^TF-\d{4,8}$/.test(code)) {
    return badRequest("รหัสรายการขนส่งต้องมีรูปแบบ TF-0001");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("deliveries")
    .select(DELIVERY_SELECT)
    .eq("delivery_code", code)
    .maybeSingle();

  if (error) {
    console.error("ai delivery lookup failed:", error.message);
    return serverError();
  }

  if (!data) {
    return NextResponse.json({ found: false, message: `ไม่พบรายการขนส่ง ${code}` });
  }

  return NextResponse.json({
    found: true,
    delivery: toItem(data as unknown as DeliveryRow),
  });
}