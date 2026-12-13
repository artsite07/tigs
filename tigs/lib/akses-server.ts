import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { bersihkanIzin, KUKI_USAHA, type Akses, type UsahaRingkas } from "@/lib/akses";

// Siapa yang login: pemilik atau karyawan (beserta izin dan usaha aktifnya). Satu kali per permintaan.
// Tanpa baris di tabel karyawan (atau tabel belum ada) = pemilik. Pemilik tanpa usaha otomatis mendapat satu.
export const ambilAkses = cache(async (): Promise<Akses> => {
  await io(); // klien Supabase membaca Date.now() saat memeriksa sesi
  const db = await createClient();
  const { data: auth } = await db.auth.getUser();
  const user = auth.user;
  if (!user) return { userId: "", pemilikId: "", usahaId: "", karyawan: false, izin: [], usaha: [] };

  const { data: kar, error } = await db.from("karyawan").select("owner_id,izin,usaha_id").eq("user_id", user.id).maybeSingle();
  if (!error && kar) {
    const { data: u } = await db.from("usaha").select("id,nama").eq("id", kar.usaha_id).maybeSingle();
    return { userId: user.id, pemilikId: kar.owner_id, usahaId: kar.usaha_id, karyawan: true, izin: bersihkanIzin(kar.izin), usaha: u ? [u as UsahaRingkas] : [] };
  }

  const { data: daftar } = await db.from("usaha").select("id,nama").eq("owner_id", user.id).order("created_at");
  let usaha = (daftar ?? []) as UsahaRingkas[];
  if (usaha.length === 0) {
    const { data: baru } = await db.from("usaha").insert({ owner_id: user.id, nama: "Usaha saya" }).select("id,nama").single();
    if (baru) usaha = [baru as UsahaRingkas];
  }
  const kuki = (await cookies()).get(KUKI_USAHA)?.value;
  const aktif = usaha.find((u) => u.id === kuki) ?? usaha[0];
  return { userId: user.id, pemilikId: user.id, usahaId: aktif?.id ?? "", karyawan: false, izin: [], usaha };
});
