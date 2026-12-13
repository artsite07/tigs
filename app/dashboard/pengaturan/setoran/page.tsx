import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PERIODE } from "@/lib/laporan";
import { ambilPenanggung, ambilSetoran } from "@/lib/setoran";
import { ambilAkses } from "@/lib/akses-server";
import AturBiayaAdmin from "@/components/atur-biaya-admin";
import IsiSetoran from "@/components/isi-setoran";
import KepalaSub from "@/components/kepala-sub";
import Tagihan from "@/components/tagihan";
import { ambilRiwayatTransfer, ambilStatusSetoran } from "@/lib/tagihan";

export const metadata: Metadata = { title: "Setoran" };

async function Isi({ cari }: { cari: PageProps<"/dashboard/pengaturan/setoran">["searchParams"] }) {
  const q = Number((await cari).hari);
  const hari = PERIODE.some((p) => p.hari === q) ? q : 1;
  await io(); // ambilSetoran membaca Date.now()
  const db = await createClient();
  const { usahaId, karyawan } = await ambilAkses();
  const [data, ditanggung, status, riwayat] = await Promise.all([
    ambilSetoran(db, hari, usahaId),
    ambilPenanggung(db, usahaId),
    ambilStatusSetoran(db, usahaId).catch(() => null), // null bila migrasi setoran manual belum dijalankan
    ambilRiwayatTransfer(db, usahaId).catch(() => []),
  ]);

  return (
    <>
      {status && <Tagihan s={status} riwayat={riwayat} usahaId={usahaId} boleh={!karyawan} />}
      <div className="mt-4 flex items-center justify-between gap-3">
        <nav aria-label="Periode" className="flex gap-2">
          {PERIODE.map((p) => (
            <Link
              key={p.hari}
              href={`/dashboard/pengaturan/setoran?hari=${p.hari}`}
              aria-current={p.hari === hari ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${
                p.hari === hari ? "border-transparent aksen-bg" : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <AturBiayaAdmin ditanggung={ditanggung} />
      </div>
      <IsiSetoran data={data} ditanggung={ditanggung} />
    </>
  );
}

export default function Setoran({ searchParams }: PageProps<"/dashboard/pengaturan/setoran">) {
  return (
    <div className="mx-auto max-w-2xl">
      <KepalaSub judul="Setoran" />
      <p className="mt-1 text-sm text-slate-500">Biaya admin dari pesanan yang tidak dibatalkan, menurut tanggal pesanan (WIB).</p>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat setoran...</p>}>
        <Isi cari={searchParams} />
      </Suspense>
    </div>
  );
}
