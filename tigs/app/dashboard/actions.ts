"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { ambilAkses } from "@/lib/akses-server";
import { KUKI_USAHA } from "@/lib/akses";
import { createClient } from "@/lib/supabase/server";
import { STATUS, type Status } from "@/lib/pesanan";

export async function keluar() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function ubahStatus(id: string, status: Status) {
  if (!STATUS.includes(status)) return { error: "Status tidak valid." };
  const supabase = await createClient();
  const { error } = await supabase.from("pesanan").update({ status }).eq("id", id);
  return { error: error?.message ?? null };
}

// Ganti usaha (cabang) yang sedang dipakai. Hanya pemilik.
export async function pilihUsaha(id: string): Promise<{ error: string | null }> {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengganti usaha." };
  if (!a.usaha.some((u) => u.id === id)) return { error: "Usaha tidak ditemukan." };
  (await cookies()).set(KUKI_USAHA, id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  refresh();
  return { error: null };
}
