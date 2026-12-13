"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Penanggung } from "@/lib/setoran";
import { ambilAkses } from "@/lib/akses-server";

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
