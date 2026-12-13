import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { bersihkanIzin, idAktif, KUKI_USAHA, type Akses, type UsahaIkut, type UsahaRingkas } from "@/lib/akses";

// Siapa yang login dan usaha mana yang sedang dibuka. Satu kali per permintaan.
// Akun yang tidak punya usaha dan tidak diundang ke mana pun otomatis mendapat satu usaha.
export const ambilAkses = cache(async (): Promise<Akses> => {
  await io(); // klien Supabase membaca Date.now() saat memeriksa sesi
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  const user = auth.user;
  if (!user) return { userId: "", pemilikId: "", usahaId: "", karyawan: false, izin: [], usaha: [], milik: [], ikut: [] };

  await db.rpc("klaim_karyawan"); // sambungkan undangan karyawan untuk email ini
  const [kar, punya] = await Promise.all([
    db.from("karyawan").select("owner_id,izin,usaha_id").eq("user_id", user.id).order("created_at"),
    db.from("usaha").select("id,nama").eq("owner_id", user.id).order("created_at"),
  ]);
  const baris = kar.data ?? [];
  let milik = (punya.data ?? []) as UsahaRingkas[];

  let ikut: UsahaIkut[] = [];
  if (baris.length) {
    const { data } = await db.from("usaha").select("id,nama").in("id", baris.map((k) => k.usaha_id));
    const nama = new Map((data ?? []).map((u) => [u.id as string, u.nama as string]));
    ikut = baris.map((k) => ({ id: k.usaha_id, nama: nama.get(k.usaha_id) ?? "Usaha", pemilikId: k.owner_id, izin: bersihkanIzin(k.izin) }));
  }

  if (!kar.error && !punya.error && milik.length === 0 && ikut.length === 0) {
    const { data: baru } = await db.from("usaha").insert({ owner_id: user.id, nama: "Usaha saya" }).select("id,nama").single();
    if (baru) milik = [baru as UsahaRingkas];
  }

  const usahaId = idAktif(milik.map((u) => u.id), ikut.map((u) => u.id), (await cookies()).get(KUKI_USAHA)?.value);
  const kerja = ikut.find((u) => u.id === usahaId);
  return {
    userId: user.id,
    pemilikId: kerja?.pemilikId ?? user.id,
    usahaId,
    karyawan: !!kerja,
    izin: kerja?.izin ?? [],
    usaha: [...milik, ...ikut],
    milik,
    ikut,
  };
});
