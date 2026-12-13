import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilLaporan, PERIODE } from "@/lib/laporan";
import { ambilAkses } from "@/lib/akses-server";
import IsiLaporan from "@/components/isi-laporan";

export const metadata: Metadata = { title: "Laporan" };

async function Isi({ cari }: { cari: PageProps<"/dashboard/laporan">["searchParams"] }) {
  const q = Number((await cari).hari);
  const hari = PERIODE.some((p) => p.hari === q) ? q : 1;
  await io(); // ambilLaporan membaca Date.now()
  const { usahaId } = await ambilAkses();
  const data = await ambilLaporan(await createClient(), hari, usahaId);

  return (
    <>
      <nav aria-label="Periode" className="mt-6 flex gap-2">
        {PERIODE.map((p) => (
          <Link
            key={p.hari}
            href={`/dashboard/laporan?hari=${p.hari}`}
            aria-current={p.hari === hari ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              p.hari === hari ? "border-transparent aksen-bg" : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <IsiLaporan data={data} />
    </>
  );
}

export default function Laporan({ searchParams }: PageProps<"/dashboard/laporan">) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">Laporan</h1>
      <p className="mt-1 text-sm text-slate-500">Dihitung dari pesanan selesai, menurut tanggal pesanan (WIB).</p>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat laporan...</p>}>
        <Isi cari={searchParams} />
      </Suspense>
    </div>
  );
}
