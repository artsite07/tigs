import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { ambilSetoranAdmin } from "@/lib/admin-setoran";
import { Galat, kotak } from "@/components/admin-ui";
import { BarisTransfer, PengaturanKunci } from "@/components/admin-setoran";
import { rupiah } from "@/lib/pesanan";

export const metadata: Metadata = { title: "Setoran" };

const TAHAP = {
  kunci: ["Toleransi habis", "bg-red-100 text-red-700"],
  terlambat: ["Terlambat", "bg-amber-100 text-amber-800"],
  hitung: ["Hitung mundur", "bg-lembut text-(--aksen)"],
  aman: ["Di bawah batas", "bg-slate-100 text-slate-600"],
} as const;

async function Isi() {
  await io(); // data berubah tiap saat
  let d;
  try {
    d = await ambilSetoranAdmin();
  } catch (e) {
    return <Galat pesan={e instanceof Error ? e.message : "Terjadi kesalahan."} />;
  }
  return (
    <>
      <div className="mt-4"><PengaturanKunci aktif={d.kunciAktif} toleransi={d.toleransi} /></div>

      <h2 className="judul-bagian mt-6">Bukti transfer</h2>
      {d.transfer.length === 0 && <p className="mt-3 text-sm text-slate-500">Belum ada setoran masuk.</p>}
      <ul className="mt-3 space-y-3">{d.transfer.map((t) => <BarisTransfer key={t.id} t={t} />)}</ul>

      <h2 className="judul-bagian mt-6">Tagihan per usaha</h2>
      {d.tagihan.length === 0 && <p className="mt-3 text-sm text-slate-500">Tidak ada usaha dengan setoran tertunggak.</p>}
      <ul className={`${kotak} mt-3 divide-y divide-slate-100 !p-0`}>
        {d.tagihan.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="min-w-0 truncate font-medium">{t.nama}</span>
            <span className="flex shrink-0 items-center gap-3">
              <span className="tabular-nums">{rupiah(t.terutang)}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TAHAP[t.tahap][1]}`}>
                {TAHAP[t.tahap][0]}{t.sisa_hari != null && ` · ${t.sisa_hari} hr`}{t.terkunci && " · dikunci"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Setoran() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Setoran</h1>
      <p className="mt-1 text-sm text-slate-500">Konfirmasi bukti transfer dan pantau tenggat tiap usaha.</p>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat...</p>}>
        <Isi />
      </Suspense>
    </div>
  );
}
