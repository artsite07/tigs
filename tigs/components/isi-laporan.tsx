import type { ambilLaporan } from "@/lib/laporan";
import { rupiah } from "@/lib/pesanan";

const kotak = "kartu p-4";
const tgl = (t: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));

export default function IsiLaporan({ data }: { data: Awaited<ReturnType<typeof ambilLaporan>> }) {
  const puncak = Math.max(1, ...data.perHari.map(([, n]) => n));
  const angka = [
    ["Omzet", rupiah(data.omzet)],
    ["Pesanan selesai", data.pesanan],
    ["Rata-rata per pesanan", rupiah(data.rata)],
    ["Pesanan batal", data.batal],
  ];

  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {angka.map(([label, nilai]) => (
          <div key={label} className={kotak}>
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{nilai}</dd>
          </div>
        ))}
      </dl>

      {data.perHari.length > 1 && (
        <section className={`${kotak} mt-4`}>
          <h2 className="judul-bagian">Omzet per hari</h2>
          <ul className="mt-3 space-y-1.5">
            {data.perHari.map(([t, n]) => (
              <li key={t} className="flex items-center gap-3 text-sm tabular-nums">
                <span className="w-14 shrink-0 text-slate-500">{tgl(t)}</span>
                <span className="h-3 flex-1">
                  <span className="block h-full rounded-r aksen-bg" style={{ width: `${(n / puncak) * 100}%` }} />
                </span>
                <span className="w-28 shrink-0 text-right">{rupiah(n)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${kotak} mt-4`}>
        <h2 className="judul-bagian">Produk terlaris</h2>
        {data.terlaris.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Belum ada pesanan selesai di periode ini.</p>
        ) : (
          <ol className="mt-2 divide-y divide-slate-100">
            {data.terlaris.map(([nama, x]) => (
              <li key={nama} className="flex gap-3 py-2 text-sm tabular-nums">
                <span className="flex-1 font-medium">{nama}</span>
                <span className="text-slate-500">{x.jumlah} terjual</span>
                <span className="w-28 text-right">{rupiah(x.omzet)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
