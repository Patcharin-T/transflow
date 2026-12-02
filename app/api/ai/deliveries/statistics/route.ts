import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DeliveryStatus } from "@/lib/deliveryStatus";
import {
  checkApiKey,
  checkSession,
  badRequest,
  resolveDate,
  serverError,
  thaiDate,
} from "@/lib/ai-api";

type Counts = Record<DeliveryStatus, number> & { total: number; unfinished: number };

const emptyCounts = (): Counts => ({
  total: 0,
  pending: 0,
  assigned: 0,
  in_transit: 0,
  delivered: 0,
  unfinished: 0,
});

function add(counts: Counts, status: DeliveryStatus) {
  counts.total += 1;
  counts[status] += 1;
  if (status !== "delivered") counts.unfinished += 1;
}

export async function GET(request: Request) {
  const denied = checkApiKey(request);
  if (denied) return denied;

  const noSession = await checkSession(request);
  if (noSession) return noSession;

  const sp = new URL(request.url).searchParams;
  const from = sp.get("from");
  const to = sp.get("to");
    const dateParam = sp.get("date") || null;

  let start: string | null;
  let end: string | null;

  if (from && to) {
    start = resolveDate(from);
    end = resolveDate(to);
    if (!start || !end) return badRequest("from และ to ต้องเป็นรูปแบบ YYYY-MM-DD");
    if (start > end) return badRequest("from ต้องไม่มากกว่า to");
    const days = (Date.parse(end) - Date.parse(start)) / 86400000;
    if (days > 30) return badRequest("ช่วงวันที่ต้องไม่เกิน 31 วัน");
  } else {
    // ถ้าไม่ระบุอะไรเลย ใช้วันนี้
    start = end = resolveDate(dateParam ?? "today");
    if (!start) return badRequest("date ต้องเป็น today หรือรูปแบบ YYYY-MM-DD");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("deliveries")
    .select("delivery_date, status")
    .gte("delivery_date", start)
    .lte("delivery_date", end!)
    .limit(5000);

  if (error) {
    console.error("ai statistics failed:", error.message);
    return serverError();
  }

  const summary = emptyCounts();
  const perDay = new Map<string, Counts>();

  for (const row of (data ?? []) as { delivery_date: string; status: DeliveryStatus }[]) {
    add(summary, row.status);
    if (!perDay.has(row.delivery_date)) perDay.set(row.delivery_date, emptyCounts());
    add(perDay.get(row.delivery_date)!, row.status);
  }

  const days = Array.from(perDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, counts]) => ({ date, date_th: thaiDate(date), ...counts }));

  return NextResponse.json({
    from: start,
    to: end,
    from_th: thaiDate(start),
    to_th: thaiDate(end!),
    summary,
    days,
  });
}