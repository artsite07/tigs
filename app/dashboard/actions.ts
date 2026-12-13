"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { ambilAkses } from "@/lib/akses-server";
import { KUKI_USAHA, rumahKaryawan } from "@/lib/akses";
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

// Ganti usaha yang sedang dibuka (milik sendiri atau tempat kerja).
export async function pilihUsaha(id: string): Promise<{ error: string | null }> {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (!a.usaha.some((u) => u.id === id)) return { error: "Usaha tidak ditemukan." };
  (await cookies()).set(KUKI_USAHA, id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  const kerja = a.ikut.find((u) => u.id === id);
  if (kerja) redirect(rumahKaryawan(kerja.izin)); // halaman sekarang belum tentu boleh dibuka
  refresh();
  return { error: null };
}
