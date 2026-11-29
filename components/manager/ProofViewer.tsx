"use client";

import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import Modal from "@/components/Modal";
import { createClient } from "@/lib/supabase/client";

export default function ProofViewer({
  deliveryId,
  code,
}: {
  deliveryId: string;
  code: string;
}) {
  const [open, setOpen] = useState(false);
  const [urls, setUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function openViewer() {
    setOpen(true);
    setLoading(true);
    setError("");
    setUrls([]);

    const supabase = createClient();

    const { data: proofs, error: dbError } = await supabase
      .from("delivery_proofs")
      .select("image_path")
      .eq("delivery_id", deliveryId)
      .order("created_at");

    if (dbError) {
      setError("โหลดข้อมูลไม่สำเร็จ");
      setLoading(false);
      return;
    }

    const paths = (proofs ?? []).map((p) => p.image_path);

    if (paths.length > 0) {
      // ลิงก์ชั่วคราว หมดอายุใน 10 นาที
      const { data: signed, error: signError } = await supabase.storage
        .from("delivery-proofs")
        .createSignedUrls(paths, 600);

      if (signError) {
        setError("โหลดรูปไม่สำเร็จ");
        setLoading(false);
        return;
      }

      setUrls(
        (signed ?? [])
          .map((s) => s.signedUrl)
          .filter((u): u is string => !!u)
      );
    }

    setLoading(false);
  }

  return (
    <>
      <button
        onClick={openViewer}
        className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
      >
        <ImageIcon className="h-3.5 w-3.5" />
        ดูหลักฐาน
      </button>

      {open && (
        <Modal title={`หลักฐานการจัดส่ง ${code}`} onClose={() => setOpen(false)}>
          {loading && <p className="text-sm text-slate-500">กำลังโหลด...</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {!loading && !error && urls.length === 0 && (
            <p className="text-sm text-slate-500">ไม่มีรูปหลักฐานของรายการนี้</p>
          )}
          <div className="space-y-3">
            {urls.map((u) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={u} src={u} alt="รูปหลักฐาน" className="w-full rounded-lg" />
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}