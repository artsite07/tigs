"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { buatAdmin } from "@/lib/supabase/admin";
import { ambilAkses } from "@/lib/akses-server";
import { bersihkanIzin, type Izin } from "@/lib/akses";

export type Hasil = { ok?: string; error?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TANPA_KUNCI = "SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local (kunci service_role dari Supabase → Project Settings → API). Isi lalu jalankan ulang server.";

// Hanya pemilik yang boleh mengelola karyawan.
async function cekPemilik(): Promise<{ error: string } | { pemilikId: string; usahaId: string }> {
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengelola karyawan." };
  return { pemilikId: a.userId, usahaId: a.usahaId };
}

export async function tambahKaryawan(d: { email: string; nama: string; sandi: string; izin: Izin[] }): Promise<Hasil> {
  const email = String(d.email ?? "").trim().toLowerCase();
  const nama = String(d.nama ?? "").trim().slice(0, 80);
  const sandi = String(d.sandi ?? "");
  const izin = bersihkanIzin(d.izin);
  if (!EMAIL.test(email)) return { error: "Email tidak valid." };
  if (sandi.length < 8) return { error: "Kata sandi minimal 8 karakter." };

  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const admin = buatAdmin();
  if (!admin) return { error: TANPA_KUNCI };

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: sandi,
    email_confirm: true,
    user_metadata: nama ? { nama } : {},
  });
  if (error || !data.user) {
    return { error: /already|registered|exists/i.test(error?.message ?? "") ? "Email itu sudah terdaftar." : (error?.message ?? "Gagal membuat akun.") };
  }

  const db = await createClient();
  const { error: e2 } = await db.from("karyawan").insert({ owner_id: cek.pemilikId, usaha_id: cek.usahaId, user_id: data.user.id, email, nama: nama || null, izin });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id); // jangan tersisa akun tanpa data karyawan
    return { error: e2.message };
  }
  refresh();
  return { ok: `Karyawan ${email} ditambahkan.` };
}

export async function simpanKaryawan(id: string, izinBaru: Izin[], sandi: string): Promise<Hasil> {
  const izin = bersihkanIzin(izinBaru);
  const kataSandi = String(sandi ?? "");
  if (kataSandi && kataSandi.length < 8) return { error: "Kata sandi minimal 8 karakter." };

  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const db = await createClient();
  const { data, error } = await db.from("karyawan").update({ izin }).eq("id", id).eq("owner_id", cek.pemilikId).select("user_id").maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "Karyawan tidak ditemukan." };

  if (kataSandi) {
    const admin = buatAdmin();
    if (!admin) return { error: TANPA_KUNCI };
    const { error: e2 } = await admin.auth.admin.updateUserById(data.user_id, { password: kataSandi });
    if (e2) return { error: `Akses disimpan, tapi kata sandi gagal diganti: ${e2.message}` };
  }
  refresh();
  return { ok: "Perubahan disimpan." };
}

export async function hapusKaryawan(id: string): Promise<Hasil> {
  const cek = await cekPemilik();
  if ("error" in cek) return cek;
  const admin = buatAdmin();
  if (!admin) return { error: TANPA_KUNCI };

  const db = await createClient();
  const { data, error } = await db.from("karyawan").select("user_id").eq("id", id).eq("owner_id", cek.pemilikId).maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "Karyawan tidak ditemukan." };

  // hapus akun login; baris karyawan ikut terhapus (cascade)
  const { error: e2 } = await admin.auth.admin.deleteUser(data.user_id);
  if (e2) return { error: e2.message };
  refresh();
  return {};
}
