import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import type { Metadata } from "next";
import { ambilRingkasanAdmin } from "@/lib/admin-data";
import { wajibSuperAdmin } from "@/lib/super-admin";
import { rupiah } from "@/lib/pesanan";
import { bacaHari, Galat, GrafikHarian, kotak, KartuAngka, PilihPeriode, RingkasanPeriode } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Ringkasan" };

async function Isi({ cari }: { cari: PageProps<"/admin">["searchParams"] }) {
  await wajibSuperAdmin();
  const hari = bacaHari((await cari).hari);
  await io(); // ambilRingkasanAdmin membaca Date.now()
  let d;
  try {
    d = await ambilRingkasanAdmin(hari);
  } catch (e) {
    return <Galat pesan={e instanceof Error ? e.message : "Terjadi kesalahan."} />;
  }
  return (
    <>
      <div className="mt-4"><PilihPeriode basis="/admin" hari={hari} /></div>
      <KartuAngka
        data={[
          ["Usaha", d.usaha, `${d.pemilik} pemilik`],
          ["Pengguna", d.pengguna, `${d.penggunaBaru} baru 30 hari terakhir`],
          ["Karyawan", d.karyawan],
          ["Produk", d.produk],
          ["Pesanan aktif", d.aktif, "Baru, diproses, siap"],
          ["Semua pesanan", d.pesananSemua, "Sepanjang waktu"],
        ]}
      />
      <h2 className="judul-bagian mt-6">Periode dipilih</h2>
      <RingkasanPeriode a={d.total} />
      <GrafikHarian judul="Setoran per hari" data={d.perHari} ambil={(a) => a.setoran} format={rupiah} />
      <GrafikHarian judul="Pesanan per hari" data={d.perHari} ambil={(a) => a.pesanan} format={(n) => `${n}×`} />
      <section className={`${kotak} mt-4`}>
        <h2 className="judul-bagian">Usaha teratas (omzet)</h2>
        {d.papan.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Belum ada usaha.</p>
        ) : (
          <ol className="mt-2 divide-y divide-slate-100">
            {d.papan.map(({ usaha, angka }) => (
              <li key={usaha.id}>
                <Link href={`/admin/usaha/${usaha.id}?hari=${hari}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{usaha.nama}</span>
                    <span className="block truncate text-xs text-slate-500">{usaha.pemilik}</span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block">{rupiah(angka.omzet)}</span>
                    <span className="block text-xs text-slate-400">{angka.pesanan} pesanan</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default function Ringkasan({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">Ringkasan platform</h1>
      <p className="mt-1 text-sm text-slate-500">Seluruh usaha di Tigs. Periode menurut tanggal pesanan (WIB).</p>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat ringkasan...</p>}>
        <Isi cari={searchParams} />
      </Suspense>
    </div>
  );
}
