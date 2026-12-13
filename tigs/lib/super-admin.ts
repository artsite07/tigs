import { cache } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { adalahSuperAdmin } from "@/lib/akses";

// Pengguna login saat ini jika ia super admin, selain itu null. Satu kali per permintaan.
export const ambilSuperAdmin = cache(async (): Promise<{ id: string; email: string } | null> => {
  await io(); // klien Supabase membaca Date.now() saat memeriksa sesi
  const db = await createClient();
  const { data } = await db.auth.getUser();
  const u = data.user;
  if (!u || !adalahSuperAdmin(u.email)) return null;
  return { id: u.id, email: u.email! };
});

// Dipanggil di awal setiap halaman /admin dan fungsi datanya (layout dan halaman dirender terpisah,
// jadi layout saja tidak cukup).
export async function wajibSuperAdmin() {
  const sa = await ambilSuperAdmin();
  if (!sa) redirect("/dashboard");
  return sa;
}
