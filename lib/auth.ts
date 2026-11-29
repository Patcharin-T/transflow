import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "manager" | "driver";

export type CurrentProfile = {
  id: string;
  full_name: string;
  role: Role;
};

// ดึงโปรไฟล์ของผู้ใช้ที่ล็อกอินอยู่ (ถ้าไม่ได้ล็อกอินคืน null)
export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", userId)
    .single();

  return profile as CurrentProfile | null;
}

// บังคับว่าต้องเป็น role นี้ ถ้าไม่ใช่ให้ส่งไปหน้าที่ถูกต้อง
export async function requireRole(role: Role): Promise<CurrentProfile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== role) {
    redirect(profile.role === "manager" ? "/manager" : "/driver");
  }
  return profile;
}