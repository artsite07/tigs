import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ambilDetailUsaha } from "@/lib/admin-data";
import { wajibSuperAdmin } from "@/lib/super-admin";
import { rupiah } from "@/lib/pesanan";
import { bacaHari, Galat, GrafikHarian, kotak, KartuAngka, PilihPeriode, RingkasanPeriode, tglWaktu } from "@/components/admin-ui";
import Merek from "@/components/merek";

export const metadata: Metadata = { title: "Detail usaha" };

async function Isi({ params, cari }: { params: PageProps<"/admin/usaha/[id]">["params"]; cari: PageProps<"/admin/usaha/[id]">["searchParams"] }) {
  await wajibSuperAdmin();
  const { id } = await params;
  const hari = bacaHari((await cari).hari);
  await io(); // ambilDetailUsaha membaca Date.now()
  let d;
  try {
    d = await ambilDetailUsaha(id, hari);
  } catch (e) {
    return <Galat pesan={e instanceof Error ? e.message : "Terjadi kesalahan."} />;
  }
  if (!d) notFound();
  const { usaha } = d;

  return (
    <>
      <section className={`${kotak} mt-4 flex items-start gap-4`}>
        <Merek nama={usaha.nama} logo={usaha.logo} />
        <dl className="min-w-0 flex-1 space-y-1 text-sm">
          <div><dt className="inline text-slate-500">Pemilik: </dt><dd className="inline font-medium break-all">{usaha.pemilik}</dd></div>
          <div><dt className="inline text-slate-500">Alamat: </dt><dd className="inline">{usaha.alamat || "-"}</dd></div>
          <div><dt className="inline text-slate-500">Telepon: </dt><dd className="inline">{usaha.telepon || "-"}</dd></div>
          <div><dt className="inline text-slate-500">Terdaftar: </dt><dd className="inline">{tglWaktu(usaha.created_at)}</dd></div>
          <div><dt className="inline text-slate-500">Pesanan terakhir: </dt><dd className="inline">{tglWaktu(d.pesananTerakhir)}</dd></div>
          <div><dt className="inline text-slate-500">Biaya admin ditanggung: </dt><dd className="inline">{d.ditanggung}</dd></div>
        </dl>
      </section>

      <KartuAngka data={[["Produk", d.produk], ["Tempat/meja", d.meja], ["Karyawan", d.karyawan.length]]} />

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="judul-bagian">Periode dipilih</h2>
        <PilihPeriode basis={`/admin/usaha/${usaha.id}`} hari={hari} />
      </div>
      <RingkasanPeriode a={d.total} />
      <GrafikHarian judul="Omzet per hari" data={d.perHari} ambil={(a) => a.omzet} format={rupiah} />
      <GrafikHarian judul="Setoran per hari" data={d.perHari} ambil={(a) => a.setoran} format={rupiah} />

      <section className={`${kotak} mt-4`}>
        <h2 className="judul-bagian">Karyawan</h2>
        {d.karyawan.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Belum ada karyawan.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {d.karyawan.map((k) => (
              <li key={k.email} className="py-2.5 text-sm">
                <span className="font-medium">{k.nama || k.email}</span>
                <span className="block text-xs text-slate-500">{k.nama ? `${k.email} · ` : ""}{k.izin.join(", ") || "tanpa izin menu"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function DetailUsaha({ params, searchParams }: PageProps<"/admin/usaha/[id]">) {
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/admin/usaha" className="inline-block rounded-full bg-slate-100 px-4 py-1.5 text-sm font-medium text-slate-600 transition active:scale-95">
        ‹ Usaha
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Detail usaha</h1>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat usaha...</p>}>
        <Isi params={params} cari={searchParams} />
      </Suspense>
    </div>
  );
}
