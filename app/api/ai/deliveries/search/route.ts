import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { statusStyle } from "@/lib/deliveryStatus";
import { normalizeBill } from "@/lib/bill";
import {
  DELIVERY_SELECT,
  MAX_LIMIT,
  UNFINISHED,
  checkApiKey,
  checkSession,
  badRequest,
  cleanKeyword,
  resolveDate,
  serverError,
  toItem,
  type DeliveryRow,
} from "@/lib/ai-api";

const emptyResult = () =>
  NextResponse.json({ total: 0, returned: 0, truncated: false, items: [] });

export async function GET(request: Request) {
  const denied = checkApiKey(request);
  if (denied) return denied;

  const noSession = await checkSession(request);
  if (noSession) return noSession;

  const sp = new URL(request.url).searchParams;

  const status = sp.get("status"); // pending | assigned | in_transit | delivered | unfinished
  const dateParam = sp.get("date"); // today หรือ YYYY-MM-DD
  const customer = cleanKeyword(sp.get("customer"));
  const driver = cleanKeyword(sp.get("driver"));
  const route = cleanKeyword(sp.get("route"));
  const bill = normalizeBill(sp.get("bill") ?? "").slice(0, 50); // เลขที่บิล (ตรงทั้งหมด)
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 10, 1), MAX_LIMIT);

  if (status && status !== "unfinished" && !(status in statusStyle)) {
    return badRequest(
      "status ต้องเป็น pending, assigned, in_transit, delivered หรือ unfinished"
    );
  }

  let date: string | null = null;
  if (dateParam) {
    date = resolveDate(dateParam);
    if (!date) return badRequest("date ต้องเป็น today หรือรูปแบบ YYYY-MM-DD");
  }

  const supabase = createAdminClient();

  let query = supabase
    .from("deliveries")
    .select(DELIVERY_SELECT, { count: "exact" })
    .order("delivery_date", { ascending: false })
    .order("delivery_code", { ascending: false })
    .limit(limit);

  if (status === "unfinished") query = query.in("status", UNFINISHED);
  else if (status) query = query.eq("status", status);

  if (date) query = query.eq("delivery_date", date);
  if (bill) query = query.eq("bill_number", bill);

  // กรองตามชื่อลูกค้า
  if (customer) {
    const { data } = await supabase
      .from("customers")
      .select("id")
      .ilike("name", `%${customer}%`);
    const ids = (data ?? []).map((c) => c.id);
    if (ids.length === 0) return emptyResult();
    query = query.in("customer_id", ids);
  }

  // กรองตามคนขับและ/หรือรอบรถ: หารอบรถที่ตรงเงื่อนไข -> หารายการในรอบเหล่านั้น
  if (driver || route) {
    let routeQuery = supabase.from("routes").select("id");

    if (driver) {
      const { data } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "driver")
        .ilike("full_name", `%${driver}%`);
      const driverIds = (data ?? []).map((p) => p.id);
      if (driverIds.length === 0) return emptyResult();
      routeQuery = routeQuery.in("driver_id", driverIds);
    }
    if (route) routeQuery = routeQuery.ilike("route_name", `%${route}%`);

    const { data: routes } = await routeQuery;
    const routeIds = (routes ?? []).map((r) => r.id);
    if (routeIds.length === 0) return emptyResult();

    const { data: links } = await supabase
      .from("route_deliveries")
      .select("delivery_id")
      .in("route_id", routeIds);
    const deliveryIds = (links ?? []).map((l) => l.delivery_id);
    if (deliveryIds.length === 0) return emptyResult();

    query = query.in("id", deliveryIds);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("ai search failed:", error.message);
    return serverError();
  }

  const items = ((data ?? []) as unknown as DeliveryRow[]).map(toItem);
  const total = count ?? items.length;

  return NextResponse.json({
    total,
    returned: items.length,
    truncated: total > items.length,
    items,
  });
}