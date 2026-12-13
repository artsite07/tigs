"use server";

import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";

// Pemanggil harus login dan (bila karyawan) berizin Pesanan; RLS di database yang memutuskan akhirnya.
async function izinkan() {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." } as const;
  if (a.karyawan && !a.izin.includes("pesanan")) return { error: "Anda tidak punya akses masukan." } as const;
  return { usahaId: a.usahaId } as const;
}

// id = satu masukan; tanpa id = semua yang belum dibaca.
export async function tandaiDibaca(id?: number): Promise<{ error?: string }> {
  const z = await izinkan();
  if ("error" in z) return { error: z.error };
  const db = await createClient();
  let q = db.from("masukan").update({ dibaca: true }).eq("usaha_id", z.usahaId).eq("dibaca", false);
  if (id !== undefined) q = q.eq("id", Number(id) || 0);
  const { error } = await q;
  return error ? { error: error.message } : {};
}

export async function hapusMasukan(id: number): Promise<{ error?: string }> {
  const z = await izinkan();
  if ("error" in z) return { error: z.error };
  const db = await createClient();
  const { error } = await db.from("masukan").delete().eq("usaha_id", z.usahaId).eq("id", Number(id) || 0);
  return error ? { error: error.message } : {};
}
