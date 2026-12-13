import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { ambilMasukan, type Masukan } from "@/lib/masukan";
import DaftarMasukan from "@/components/daftar-masukan";

export const metadata: Metadata = { title: "Masukan" };

async function Isi() {
  const { usahaId } = await ambilAkses();
  let awal: Masukan[] = [];
  try {
    awal = await ambilMasukan(await createClient(), usahaId);
  } catch (e) {
    return (
      <p className="kartu p-6 text-sm text-red-600">
        Masukan belum aktif: {e instanceof Error ? e.message : "gagal memuat"}. Jalankan migrasi supabase/migrations/20261214130000_masukan.sql.
      </p>
    );
  }
  return <DaftarMasukan key={usahaId} awal={awal} usahaId={usahaId} />;
}

export default function HalamanMasukan() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Memuat masukan...</p>}>
      <Isi />
    </Suspense>
  );
}
