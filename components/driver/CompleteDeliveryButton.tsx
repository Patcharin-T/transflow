"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import Modal from "@/components/Modal";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image";

export default function CompleteDeliveryButton({ deliveryId }: { deliveryId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [proofSaved, setProofSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function closeModal() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setOpen(false);
    setFile(null);
    setPreviewUrl(null);
    setProofSaved(false);
    setError("");
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
    setProofSaved(false); // เลือกรูปใหม่ ต้องอัปโหลดใหม่
    setError("");
  }

  async function handleConfirm() {
    if (!file && !proofSaved) return;
    setLoading(true);
    setError("");

    const supabase = createClient();

    // ขั้นที่ 1: ย่อรูป อัปโหลด และบันทึกว่ารูปนี้เป็นหลักฐานของรายการนี้
    if (!proofSaved) {
      try {
        const blob = await compressImage(file!);
        const path = `${deliveryId}/${Date.now()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from("delivery-proofs")
          .upload(path, blob, { contentType: "image/jpeg" });
        if (uploadError) throw uploadError;

        const { error: insertError } = await supabase
          .from("delivery_proofs")
          .insert({ delivery_id: deliveryId, image_path: path });
        if (insertError) throw insertError;

        setProofSaved(true);
      } catch {
        setError("อัปโหลดรูปไม่สำเร็จ กรุณาตรวจสอบสัญญาณอินเทอร์เน็ตแล้วลองใหม่");
        setLoading(false);
        return;
      }
    }

    // ขั้นที่ 2: เปลี่ยนสถานะเป็นจัดส่งสำเร็จ
    const { error: rpcError } = await supabase.rpc("driver_update_status", {
      p_delivery_id: deliveryId,
      p_new_status: "delivered",
    });

    setLoading(false);

    if (rpcError) {
      setError("บันทึกรูปแล้ว แต่เปลี่ยนสถานะไม่สำเร็จ กรุณากดยืนยันอีกครั้ง");
      return;
    }

    closeModal();
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mt-4 h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white active:bg-blue-700"
      >
        จัดส่งสำเร็จ
      </button>

      {open && (
        <Modal title="ถ่ายรูปหลักฐานการจัดส่ง" onClose={closeModal}>
          <div className="space-y-4">
            <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-600 font-medium text-blue-700 active:bg-blue-50">
              <Camera className="h-5 w-5" />
              {file ? "ถ่ายใหม่" : "ถ่ายรูป / เลือกรูป"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="ตัวอย่างรูปหลักฐาน"
                className="max-h-64 w-full rounded-lg object-contain"
              />
            )}

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={closeModal}
                disabled={loading}
                className="h-12 flex-1 rounded-xl border border-slate-300 text-slate-600 disabled:opacity-60"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading || (!file && !proofSaved)}
                className="h-12 flex-[2] rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-50"
              >
                {loading ? "กำลังบันทึก..." : "ยืนยันจัดส่งสำเร็จ"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}