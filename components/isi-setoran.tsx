import type { ambilSetoran, Penanggung } from "@/lib/setoran";
import { BIAYA_ADMIN } from "@/lib/setoran";
import { rupiah } from "@/lib/pesanan";

const kotak = "kartu p-4";
const tgl = (t: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));

export default function IsiSetoran({
  data,
  ditanggung,
}: {
  data: Awaited<ReturnType<typeof ambilSetoran>>;
  ditanggung: Penanggung;
}) {
  const puncak = Math.max(1, ...data.perHari.map(([, x]) => x.setor));

  return (
    <>
      <section className="mt-4 rounded-2xl aksen-bg p-5 text-white">
        <p className="text-sm text-blue-100">Yang harus disetor</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums">{rupiah(data.total)}</p>
        <p className="mt-1 text-sm text-blue-100">
          {data.pesanan} pesanan × {rupiah(BIAYA_ADMIN)}
        </p>
      </section>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <div className={kotak}>
          <dt className="text-sm text-slate-500">Dibayar pelanggan</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">{rupiah(data.dariPelanggan)}</dd>
          <p className="mt-0.5 text-xs text-slate-400">Sudah ada di kas toko</p>
        </div>
        <div className={kotak}>
          <dt className="text-sm text-slate-500">Ditanggung toko</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">{rupiah(data.ditanggungToko)}</dd>
          <p className="mt-0.5 text-xs text-slate-400">Dari kas toko sendiri</p>
        </div>
      </dl>

      <p className="mt-3 text-sm text-slate-500">
        Biaya admin {rupiah(BIAYA_ADMIN)} per pesanan, saat ini ditanggung{" "}
        <span className="font-medium text-slate-900">{ditanggung === "pelanggan" ? "pelanggan" : "toko"}</span>.
      </p>

      {data.perHari.length > 1 && (
        <section className={`${kotak} mt-4`}>
          <h2 className="judul-bagian">Setoran per hari</h2>
          <ul className="mt-3 space-y-1.5">
            {data.perHari.map(([t, x]) => (
              <li key={t} className="flex items-center gap-3 text-sm tabular-nums">
                <span className="w-14 shrink-0 text-slate-500">{tgl(t)}</span>
                <span className="h-3 flex-1">
                  <span className="block h-full rounded-r aksen-bg" style={{ width: `${(x.setor / puncak) * 100}%` }} />
                </span>
                <span className="w-10 shrink-0 text-right text-slate-400">{x.pesanan}×</span>
                <span className="w-24 shrink-0 text-right">{rupiah(x.setor)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.pesanan === 0 && (
        <p className="mt-6 text-center text-sm text-slate-500">Belum ada pesanan yang dikenai biaya admin di periode ini.</p>
      )}
    </>
  );
}
