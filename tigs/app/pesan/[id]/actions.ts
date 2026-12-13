"use server";

import { createClient } from "@/lib/supabase/server";

export type BarisPesan = { produk_id: string; varian_id: string | null; jumlah: number };
export type HasilPesan = { error?: string; id?: string; nomor?: number; total?: number; biaya_admin?: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function kirimPesanan(mejaId: string, item: BarisPesan[], catatan: string): Promise<HasilPesan> {
  if (!UUID.test(mejaId)) return { error: "Tempat tidak valid." };
  if (!Array.isArray(item) || item.length === 0) return { error: "Pilih menu dulu." };
  const bersih = item.map((i) => ({
    produk_id: String(i.produk_id),
    varian_id: i.varian_id ? String(i.varian_id) : null,
    jumlah: Math.trunc(Number(i.jumlah)),
  }));
  if (bersih.some((i) => !UUID.test(i.produk_id) || (i.varian_id !== null && !UUID.test(i.varian_id)) || !(i.jumlah >= 1 && i.jumlah <= 99))) {
    return { error: "Data pesanan tidak valid." };
  }

  const db = await createClient();
  const { data, error } = await db.rpc("buat_pesanan", {
    p_meja: mejaId,
    p_item: bersih,
    p_catatan: String(catatan ?? "").slice(0, 300) || null,
  });
  if (error) return { error: error.message };
  const h = data as { id?: string; nomor: number; total: number; biaya_admin: number };
  return { id: h.id, nomor: h.nomor, total: h.total, biaya_admin: h.biaya_admin };
}
