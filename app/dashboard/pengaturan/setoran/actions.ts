"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Penanggung } from "@/lib/setoran";
import { ambilAkses } from "@/lib/akses-server";
import { rupiah } from "@/lib/pesanan";
import { ambilStatusSetoran, MIN_SETOR } from "@/lib/tagihan";

export async function simpanPenanggung(ditanggung: Penanggung): Promise<{ error: string | null }> {
  if (ditanggung !== "pelanggan" && ditanggung !== "toko") return { error: "Pilihan tidak valid." };
  const db = await createClient();
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengubah ini." };
  const { error } = await db.from("setelan_admin").upsert({ owner_id: a.pemilikId, usaha_id: a.usahaId, ditanggung }, { onConflict: "usaha_id" });
  if (error) return { error: error.message };
  refresh();
  return { error: null };
}

// Toko mengirim bukti transfer; super admin yang mengonfirmasi. Hanya pemilik, satu kiriman menunggu per usaha.
export async function kirimSetoran(jumlah: number, path: string): Promise<{ error: string | null }> {
  const db = await createClient();
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengirim setoran." };
  const nilai = Math.trunc(Number(jumlah));
  if (!(nilai >= MIN_SETOR)) return { error: `Minimal setor ${rupiah(MIN_SETOR)}.` };
  if (typeof path !== "string" || !path.startsWith(`${a.usahaId}/`)) return { error: "Bukti tidak valid." };
  const s = await ambilStatusSetoran(db, a.usahaId);
  if (!s) return { error: "Usaha tidak ditemukan." };
  if (s.menunggu) return { error: "Setoran sebelumnya masih diperiksa." };
  if (nilai > s.terutang) return { error: `Jumlah melebihi yang harus disetor (${rupiah(s.terutang)}).` };
  const { error } = await db.from("setoran_transfer").insert({ usaha_id: a.usahaId, jumlah: nilai, bukti_path: path });
  if (error) return { error: error.message };
  refresh();
  return { error: null };
}
