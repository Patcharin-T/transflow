import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { statusStyle, type DeliveryStatus } from "@/lib/deliveryStatus";

export const UNFINISHED: DeliveryStatus[] = ["pending", "assigned", "in_transit"];
export const MAX_LIMIT = 20;

// คอลัมน์ที่อนุญาตให้ส่งให้บอต (ไม่มีเบอร์โทรใดๆ)
export const DELIVERY_SELECT =
  "delivery_code, product_description, quantity, delivery_date, note, status, delivered_at, customers(name), customer_addresses(label, address_line), route_deliveries(routes(route_name, work_date, profiles(full_name)))";

// ---------- ตรวจรหัสลับ ----------
// รับได้ทั้ง header "x-api-key: <รหัส>" และ "Authorization: Bearer <รหัส>"
export function checkApiKey(request: Request): NextResponse | null {
  const expected = process.env.AI_API_KEY;
  if (!expected) {
    return NextResponse.json({ error: "server_not_configured" }, { status: 500 });
  }

  const auth = request.headers.get("authorization");
  const provided =
    request.headers.get("x-api-key") ??
    (auth?.startsWith("Bearer ") ? auth.slice(7) : "");

  // เทียบค่า hash ที่ความยาวเท่ากันด้วยฟังก์ชันที่ใช้เวลาคงที่
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  if (!timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}

export function badRequest(message: string) {
  return NextResponse.json({ error: "bad_request", message }, { status: 400 });
}

export function serverError() {
  return NextResponse.json(
    { error: "server_error", message: "ระบบขัดข้อง กรุณาลองใหม่ภายหลัง" },
    { status: 500 }
  );
}

// ---------- วันที่ ----------
export function todayBangkok() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}

// รับ "today" หรือ "YYYY-MM-DD" คืนค่า YYYY-MM-DD (ถ้าไม่ถูกต้องคืน null)
export function resolveDate(value: string): string | null {
  const v = value.trim().toLowerCase();
  if (v === "today") return todayBangkok();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return null;
  return v;
}

// "2026-11-15" -> "15 พฤศจิกายน 2569"
export function thaiDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// เวลาในฐานข้อมูล -> "15 พฤศจิกายน 2569 เวลา 15:30 น."
export function thaiDateTime(timestamp: string) {
  const d = new Date(timestamp);
  const datePart = d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
  const timePart = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bangkok",
  });
  return `${datePart} เวลา ${timePart} น.`;
}

// ---------- ทำความสะอาดคำค้น ----------
export function cleanKeyword(value: string | null) {
  if (!value) return "";
  return value.replace(/[%_,()*\\]/g, "").trim().slice(0, 50);
}

// ---------- แปลงแถวข้อมูลเป็นรูปแบบที่ส่งให้บอต ----------
type RouteLink = {
  routes: {
    route_name: string;
    work_date: string;
    profiles: { full_name: string } | null;
  } | null;
};

export type DeliveryRow = {
  delivery_code: string;
  product_description: string;
  quantity: number;
  delivery_date: string;
  note: string | null;
  status: DeliveryStatus;
  delivered_at: string | null;
  customers: { name: string } | null;
  customer_addresses: { label: string; address_line: string } | null;
  route_deliveries: RouteLink | RouteLink[] | null;
};

export function toItem(row: DeliveryRow) {
  const link = Array.isArray(row.route_deliveries)
    ? row.route_deliveries[0]
    : row.route_deliveries;
  const route = link?.routes ?? null;
  const driver = route?.profiles?.full_name ?? null;

  let responsible: string;
  if (!route) responsible = "ยังไม่ได้จัดเข้ารอบรถ (ยังไม่มีผู้รับผิดชอบ)";
  else if (!driver) responsible = "ยังไม่ได้มอบหมายคนขับ";
  else responsible = driver;

  return {
    delivery_code: row.delivery_code,
    status: row.status,
    status_label: statusStyle[row.status].label,
    customer: row.customers?.name ?? null,
    address_label: row.customer_addresses?.label ?? null,
    address: row.customer_addresses?.address_line ?? null,
    product: row.product_description,
    quantity: row.quantity,
    delivery_date: row.delivery_date,
    delivery_date_th: thaiDate(row.delivery_date),
    delivered_at_th: row.delivered_at ? thaiDateTime(row.delivered_at) : null,
    note: row.note,
    route_name: route?.route_name ?? null,
    route_date_th: route ? thaiDate(route.work_date) : null,
    driver,
    responsible,
  };
}