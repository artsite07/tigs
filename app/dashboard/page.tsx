import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilPesanan } from "@/lib/pesanan";
import { ambilAkses } from "@/lib/akses-server";
import PapanPesanan from "@/components/papan-pesanan";

export const metadata: Metadata = { title: "Pesanan" };

async function Isi() {
  await io(); // ambilPesanan membaca Date.now()
  const { usahaId } = await ambilAkses();
  const awal = await ambilPesanan(await createClient(), usahaId);
  return <PapanPesanan key={usahaId} awal={awal} usahaId={usahaId} />;
}

export default function Pesanan() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Memuat pesanan...</p>}>
      <Isi />
    </Suspense>
  );
}
