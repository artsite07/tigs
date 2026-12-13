"use server";

import { refresh } from "next/cache";
import { buatAdmin } from "@/lib/supabase/admin";
import { wajibSuperAdmin } from "@/lib/super-admin";

type Hasil = { error: string | null };

async function klien() {
  await wajibSuperAdmin(); // setiap aksi dicek ulang, bukan hanya layout
  return buatAdmin();
}

export async function putuskanSetoran(id: string, setuju: boolean, catatan: string): Promise<Hasil> {
  const db = await klien();
  if (!db) return { error: "SUPABASE_SERVICE_ROLE_KEY belum diatur." };
  const alasan = String(catatan ?? "").trim().slice(0, 200);
  if (!setuju && !alasan) return { error: "Isi alasan penolakan." };
  const { data, error } = await db
    .from("setoran_transfer")
    .update({ status: setuju ? "terkonfirmasi" : "ditolak", catatan: setuju ? null : alasan, diputuskan_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "menunggu")
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Setoran ini sudah diputuskan." };
  refresh();
  return { error: null };
}

export async function simpanKunci(aktif: boolean, toleransi: number): Promise<Hasil> {
  const db = await klien();
  if (!db) return { error: "SUPABASE_SERVICE_ROLE_KEY belum diatur." };
  const hari = Math.trunc(Number(toleransi));
  if (!(hari >= 0 && hari <= 60)) return { error: "Toleransi 0 sampai 60 hari." };
  const { error } = await db.from("setelan_platform").update({ kunci_aktif: !!aktif, toleransi_hari: hari }).eq("id", true);
  if (error) return { error: error.message };
  refresh();
  return { error: null };
}
