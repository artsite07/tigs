import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import { ambilDaftarUsaha } from "@/lib/admin-data";
import { wajibSuperAdmin } from "@/lib/super-admin";
import { rupiah } from "@/lib/pesanan";
import { bacaHari, Galat, kotak, PilihPeriode } from "@/components/admin-ui";
import Merek from "@/components/merek";

export const metadata: Metadata = { title: "Usaha" };

async function Isi({ cari }: { cari: PageProps<"/admin/usaha">["searchParams"] }) {
  await wajibSuperAdmin();
  const sp = await cari;
  const hari = bacaHari(sp.hari);
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().toLowerCase() ?? "";
  await io(); // ambilDaftarUsaha membaca Date.now()
  let daftar;
  try {
    daftar = await ambilDaftarUsaha(hari);
  } catch (e) {
    return <Galat pesan={e instanceof Error ? e.message : "Terjadi kesalahan."} />;
  }
  const tampil = daftar
    .filter(({ usaha }) => !q || usaha.nama.toLowerCase().includes(q) || usaha.pemilik.toLowerCase().includes(q))
    .sort((a, b) => b.angka.omzet - a.angka.omzet || a.usaha.nama.localeCompare(b.usaha.nama));

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <PilihPeriode basis="/admin/usaha" hari={hari} tambahan={q ? `&q=${encodeURIComponent(q)}` : ""} />
        <form className="flex gap-2">
          <input type="hidden" name="hari" value={hari} />
          <input name="q" defaultValue={q} placeholder="Cari usaha atau email pemilik" className="isian w-64 max-w-full" />
          <button className="rounded-full aksen-bg px-4 py-2 text-sm font-medium">Cari</button>
        </form>
      </div>
      <p className="mt-3 text-sm text-slate-500">{tampil.length} dari {daftar.length} usaha</p>
      <ul className="mt-2 space-y-3">
        {tampil.map(({ usaha, angka, karyawan }) => (
          <li key={usaha.id}>
            <Link href={`/admin/usaha/${usaha.id}?hari=${hari}`} className={`${kotak} flex items-center gap-3 transition active:scale-[0.99]`}>
              <Merek nama={usaha.nama} logo={usaha.logo} />
              <span className="min-w-0 flex-1 truncate text-xs text-slate-500">{usaha.pemilik}</span>
              <span className="hidden shrink-0 text-right text-xs text-slate-500 sm:block">{karyawan} karyawan</span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block text-sm font-medium">{rupiah(angka.omzet)}</span>
                <span className="block text-xs text-slate-400">{angka.pesanan} pesanan · setor {rupiah(angka.setoran)}</span>
              </span>
            </Link>
          </li>
        ))}
        {tampil.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Tidak ada usaha yang cocok.</li>}
      </ul>
    </>
  );
}

export default function DaftarUsaha({ searchParams }: PageProps<"/admin/usaha">) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">Usaha</h1>
      <p className="mt-1 text-sm text-slate-500">Semua usaha dan cabang. Angka mengikuti periode yang dipilih.</p>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat usaha...</p>}>
        <Isi cari={searchParams} />
      </Suspense>
    </div>
  );
}
