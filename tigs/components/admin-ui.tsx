import Link from "next/link";
import { PERIODE } from "@/lib/laporan";
import { rupiah } from "@/lib/pesanan";
import type { Angka } from "@/lib/admin-data";

export const kotak = "kartu p-4";

export const bacaHari = (v: string | string[] | undefined) => {
  const q = Number(Array.isArray(v) ? v[0] : v);
  return PERIODE.some((p) => p.hari === q) ? q : 7;
};

const tgl = (t: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));
export const tglWaktu = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso))
    : "-";

export function PilihPeriode({ basis, hari, tambahan = "" }: { basis: string; hari: number; tambahan?: string }) {
  return (
    <nav aria-label="Periode" className="flex gap-2">
      {PERIODE.map((p) => (
        <Link
          key={p.hari}
          href={`${basis}?hari=${p.hari}${tambahan}`}
          aria-current={p.hari === hari ? "page" : undefined}
          className={`rounded-full border px-4 py-2 text-sm font-medium ${
            p.hari === hari ? "border-transparent aksen-bg" : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}

export function KartuAngka({ data }: { data: [string, string | number, string?][] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {data.map(([label, nilai, ket]) => (
        <div key={label} className={kotak}>
          <dt className="text-sm text-slate-500">{label}</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">{nilai}</dd>
          {ket && <p className="mt-0.5 text-xs text-slate-400">{ket}</p>}
        </div>
      ))}
    </dl>
  );
}

export function RingkasanPeriode({ a }: { a: Angka }) {
  return (
    <KartuAngka
      data={[
        ["Omzet pesanan selesai", rupiah(a.omzet), `${a.selesai} pesanan selesai`],
        ["Setoran biaya admin", rupiah(a.setoran), "Pesanan tidak dibatalkan"],
        ["Pesanan", a.pesanan, "Tidak termasuk batal"],
        ["Pesanan batal", a.batal],
      ]}
    />
  );
}

export function GrafikHarian({ judul, data, ambil, format }: { judul: string; data: [string, Angka][]; ambil: (a: Angka) => number; format: (n: number) => string }) {
  if (data.length < 2) return null;
  const puncak = Math.max(1, ...data.map(([, a]) => ambil(a)));
  return (
    <section className={`${kotak} mt-4`}>
      <h2 className="judul-bagian">{judul}</h2>
      <ul className="mt-3 space-y-1.5">
        {data.map(([t, a]) => (
          <li key={t} className="flex items-center gap-3 text-sm tabular-nums">
            <span className="w-14 shrink-0 text-slate-500">{tgl(t)}</span>
            <span className="h-3 flex-1">
              <span className="block h-full rounded-r aksen-bg" style={{ width: `${(ambil(a) / puncak) * 100}%` }} />
            </span>
            <span className="w-28 shrink-0 text-right">{format(ambil(a))}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Galat({ pesan }: { pesan: string }) {
  return <p className="mt-4 text-sm text-red-600">Gagal memuat data: {pesan}</p>;
}
