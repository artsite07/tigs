"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ambilAkses } from "@/lib/akses-server";
import { KUKI_USAHA, rumahKaryawan } from "@/lib/akses";

// Masuk ke sebuah usaha dari daftar usaha: simpan sebagai usaha aktif lalu buka. Milik sendiri maupun tempat kerja.
export async function masukUsaha(id: string): Promise<{ error: string }> {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (!a.usaha.some((u) => u.id === id)) return { error: "Usaha tidak ditemukan." };
  (await cookies()).set(KUKI_USAHA, id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  const kerja = a.ikut.find((u) => u.id === id);
  redirect(kerja ? rumahKaryawan(kerja.izin) : "/dashboard");
}
