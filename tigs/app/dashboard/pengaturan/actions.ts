"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";

export type Hasil = { ok?: string; error?: string };

export async function simpanNama(_: Hasil, form: FormData): Promise<Hasil> {
  const nama = String(form.get("nama") ?? "").trim();
  if (!nama) return { error: "Isi nama." };
  const db = await createClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return { error: "Sesi habis, masuk lagi." };
  const { error } = await db.from("profiles").upsert({ id: data.user.id, nama });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Nama disimpan." };
}

const BATAS_TEMPAT = 200; // maksimal sekali buat

export async function tambahMeja(_: Hasil, form: FormData): Promise<Hasil> {
  const nama = String(form.get("nama") ?? "").trim();
  const awal = Number.parseInt(String(form.get("awal") ?? "1"), 10);
  const jumlah = Number.parseInt(String(form.get("jumlah") ?? "1"), 10);
  if (!nama) return { error: "Isi nama tempat." };
  if (!Number.isInteger(awal) || awal < 0) return { error: "Nomor awal harus angka 0 atau lebih." };
  if (!Number.isInteger(jumlah) || jumlah < 1 || jumlah > BATAS_TEMPAT)
    return { error: `Jumlah harus 1 sampai ${BATAS_TEMPAT}.` };

  const db = await createClient();
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengubah tempat." };

  const baris = Array.from({ length: jumlah }, (_, i) => ({ owner_id: a.pemilikId, usaha_id: a.usahaId, nama: `${nama} ${awal + i}` }));
  const { data, error } = await db
    .from("meja")
    .upsert(baris, { onConflict: "usaha_id,nama", ignoreDuplicates: true })
    .select("id");
  if (error) return { error: error.message };

  const baru = data?.length ?? 0;
  const dilewati = jumlah - baru;
  refresh();
  if (baru === 0) return { error: jumlah === 1 ? `${baris[0].nama} sudah ada.` : "Semua nomor itu sudah ada." };
  const rentang = jumlah === 1 ? baris[0].nama : `${baris[0].nama} sampai ${baris[jumlah - 1].nama}`;
  return { ok: `${baru} tempat ditambahkan (${rentang})${dilewati ? `, ${dilewati} dilewati karena sudah ada` : ""}.` };
}

export async function hapusMeja(ids: string[]): Promise<Hasil> {
  if (ids.length === 0) return { error: "Belum ada yang dipilih." };
  const db = await createClient();
  const { error } = await db.from("meja").delete().in("id", ids);
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function hapusSemuaMeja(): Promise<Hasil> {
  const db = await createClient();
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengubah tempat." };
  const { error } = await db.from("meja").delete().eq("usaha_id", a.usahaId).neq("nama", "Kasir");
  if (error) return { error: error.message };
  refresh();
  return {};
}

export async function ubahSandi(_: Hasil, form: FormData): Promise<Hasil> {
  const sandi = String(form.get("sandi") ?? "");
  if (sandi.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  if (sandi !== form.get("ulang")) return { error: "Ulangan kata sandi tidak sama." };
  const db = await createClient();
  const { error } = await db.auth.updateUser({ password: sandi });
  return error ? { error: error.message } : { ok: "Kata sandi diganti." };
}

const BATAS_LOGO = 1024 * 1024; // 1 MB
const JENIS_LOGO: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function simpanUsaha(_: Hasil, form: FormData): Promise<Hasil> {
  const isi = (k: string) => String(form.get(k) ?? "").trim();
  const nama = isi("nama");
  if (!nama) return { error: "Isi nama usaha." };

  const f = form.get("logo");
  const berkas = f instanceof File && f.size > 0 ? f : null;
  if (berkas && !JENIS_LOGO[berkas.type]) return { error: "Logo harus berupa PNG, JPG, atau WebP." };
  if (berkas && berkas.size > BATAS_LOGO) return { error: "Ukuran logo maksimal 1 MB." };

  const db = await createClient();
  const a = await ambilAkses();
  if (!a.userId) return { error: "Sesi habis, masuk lagi." };
  if (a.karyawan) return { error: "Hanya pemilik yang bisa mengubah profil usaha." };

  const { data: lama } = await db.from("usaha").select("logo_path").eq("id", a.usahaId).maybeSingle();

  // undefined = logo tidak berubah, null = dihapus, string = file baru
  let logoPath: string | null | undefined;
  if (berkas) {
    logoPath = `${a.userId}/logo-${Date.now()}.${JENIS_LOGO[berkas.type]}`;
    const { error } = await db.storage.from("logo").upload(logoPath, berkas, { contentType: berkas.type });
    if (error) return { error: `Gagal mengunggah logo: ${error.message}` };
  } else if (form.get("hapus_logo") === "on") {
    logoPath = null;
  }

  const { error } = await db
    .from("usaha")
    .update({
      nama,
      telepon: isi("telepon") || null,
      ...(logoPath !== undefined && { logo_path: logoPath }),
    })
    .eq("id", a.usahaId);
  if (error) {
    if (berkas && logoPath) await db.storage.from("logo").remove([logoPath]);
    return { error: error.message };
  }

  if (logoPath !== undefined && lama?.logo_path) await db.storage.from("logo").remove([lama.logo_path]);
  refresh();
  return { ok: "Profil usaha disimpan." };
}
