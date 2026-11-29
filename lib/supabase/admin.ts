import { createClient } from "@supabase/supabase-js";

// ตัวเชื่อมสิทธิ์สูง (ข้าม RLS) ใช้ในโค้ดฝั่ง Server เท่านั้น
// ห้าม import ไฟล์นี้ใน Client Component ("use client") เด็ดขาด
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase admin configuration");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}