import { cache } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";

// Nama + logo usaha → judul & favicon tab. Tanpa logo, favicon Tigs (dari layout root) tetap dipakai.
// Ikon PWA/iOS (manifest, apple-icon) sengaja tidak diubah.
export function metaUsaha(nama: string | null | undefined, logo: string | null | undefined): Metadata {
  return { ...(logo ? { icons: { icon: [{ url: logo }] } } : {}), ...(nama ? { title: nama } : {}) };
}

// Usaha aktif pengguna login (dipakai layout dashboard, kasir, cetak-qr). Satu kali per permintaan.
export const ambilIdentitasUsaha = cache(async () => {
  const akses = await ambilAkses();
  if (!akses.usahaId) return { nama: null, logo: null };
  const db = await createClient();
  const { data } = await db.from("usaha").select("nama,logo_path").eq("id", akses.usahaId).maybeSingle();
  const logo = data?.logo_path ? db.storage.from("logo").getPublicUrl(data.logo_path).data.publicUrl : null;
  return { nama: (data?.nama as string | undefined) ?? null, logo };
});

// Menu satu tempat (halaman pelanggan), satu kali per permintaan.
export const ambilMenuMeja = cache(async (id: string) => {
  const db = await createClient();
  const { data, error } = await db.rpc("menu_meja", { p_meja: id });
  const logo = data?.usaha?.logo_path ? db.storage.from("logo").getPublicUrl(data.usaha.logo_path).data.publicUrl : null;
  return { data, error, logo };
});
