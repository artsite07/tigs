"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { KUKI_USAHA } from "@/lib/akses";
import { BUCKET_PRODUK } from "@/lib/produk";

export type Hasil = { ok?: string; error?: string };

const BATAS_USAHA = 20;

async function cekPemilik() {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." } as const;
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengelola usaha." } as const;
  return { a } as const;
}

// Tambah usaha (cabang) baru lalu langsung dipakai.
export async function tambahUsaha(namaMentah: string): Promise<Hasil> {
  const nama = String(namaMentah ?? "").trim().slice(0, 80);
  if (!nama) return { error: "Isi nama usaha." };
  const a = await ambilAkses(); // boleh juga karyawan yang ingin membuka usaha sendiri
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.milik.length >= BATAS_USAHA) return { error: `Maksimal ${BATAS_USAHA} usaha.` };

  const db = await createClient();
  const { data, error } = await db.from("usaha").insert({ owner_id: a.userId, nama }).select("id").single();
  if (error) return { error: error.message };
  (await cookies()).set(KUKI_USAHA, data.id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  refresh();
  return { ok: `${nama} ditambahkan dan sekarang dipakai.` };
}

// Hapus usaha beserta semua datanya (tempat, produk, pesanan). Tidak boleh usaha terakhir atau yang masih punya karyawan.
export async function hapusUsaha(id: string): Promise<Hasil> {
  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const { a } = cek;
  if (!a.milik.some((u) => u.id === id)) return { error: "Usaha tidak ditemukan." };
  if (a.milik.length <= 1) return { error: "Usaha terakhir tidak bisa dihapus." };

  const db = await createClient();
  const { count, error: e0 } = await db.from("karyawan").select("id", { count: "exact", head: true }).eq("usaha_id", id);
  if (e0) return { error: e0.message };
  if (count) return { error: "Usaha ini masih punya karyawan. Ganti ke usaha itu lalu hapus karyawannya dulu." };

  const [{ data: u }, { data: produk }] = await Promise.all([
    db.from("usaha").select("logo_path").eq("id", id).maybeSingle(),
    db.from("produk").select("gambar_path, varian:varian_produk(gambar_path)").eq("usaha_id", id),
  ]);
  const gambar = ((produk ?? []) as { gambar_path: string | null; varian: { gambar_path: string | null }[] }[])
    .flatMap((p) => [p.gambar_path, ...p.varian.map((v) => v.gambar_path)])
    .filter((p): p is string => !!p);

  const { error } = await db.from("usaha").delete().eq("id", id);
  if (error) return { error: error.message };

  if (gambar.length) await db.storage.from(BUCKET_PRODUK).remove(gambar);
  if (u?.logo_path) await db.storage.from("logo").remove([u.logo_path]);
  refresh();
  return { ok: "Usaha dihapus." };
}
