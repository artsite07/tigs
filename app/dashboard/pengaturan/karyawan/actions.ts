"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { bersihkanIzin, type Izin } from "@/lib/akses";

export type Hasil = { ok?: string; error?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hanya pemilik yang boleh mengelola karyawan.
async function cekPemilik(): Promise<{ error: string } | { pemilikId: string; usahaId: string }> {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengelola karyawan." };
  return { pemilikId: a.userId, usahaId: a.usahaId };
}

// Cukup email: akun tersambung sendiri saat pemilik email itu masuk (fungsi klaim_karyawan di database).
export async function tambahKaryawan(d: { email: string; nama: string; izin: Izin[] }): Promise<Hasil> {
  const email = String(d.email ?? "").trim().toLowerCase();
  const nama = String(d.nama ?? "").trim().slice(0, 80);
  const izin = bersihkanIzin(d.izin);
  if (!EMAIL.test(email)) return { error: "Email tidak valid." };

  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  if (auth.user?.email?.toLowerCase() === email) return { error: "Itu email Anda sendiri." };

  const { error } = await db.from("karyawan").insert({ owner_id: cek.pemilikId, usaha_id: cek.usahaId, email, nama: nama || null, izin });
  if (error) return { error: error.code === "23505" ? "Email itu sudah jadi karyawan di usaha ini." : error.message };
  refresh();
  return { ok: `${email} ditambahkan.` };
}

export async function simpanKaryawan(id: string, izinBaru: Izin[]): Promise<Hasil> {
  const izin = bersihkanIzin(izinBaru);
  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const db = await createClient();
  const { data, error } = await db.from("karyawan").update({ izin }).eq("id", id).eq("owner_id", cek.pemilikId).select("id").maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "Karyawan tidak ditemukan." };
  refresh();
  return { ok: "Perubahan disimpan." };
}

// Hanya mengeluarkan dari usaha ini; akun login orangnya tidak disentuh.
export async function hapusKaryawan(id: string): Promise<Hasil> {
  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const db = await createClient();
  const { error } = await db.from("karyawan").delete().eq("id", id).eq("owner_id", cek.pemilikId);
  if (error) return { error: error.message };
  refresh();
  return {};
}
