import { rupiah } from "@/lib/pesanan";
import { BATAS_TAGIH, HARI_TEMPO, type SetoranTransfer, type StatusSetoran } from "@/lib/tagihan";
import FormBayar from "@/components/form-bayar";

const tgl = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", timeZone: "Asia/Jakarta" }).format(new Date(iso)) : "";

const LABEL = { menunggu: "Menunggu", terkonfirmasi: "Terkonfirmasi", ditolak: "Ditolak" } as const;
const WARNA = { menunggu: "bg-amber-100 text-amber-800", terkonfirmasi: "bg-emerald-100 text-emerald-800", ditolak: "bg-red-100 text-red-700" } as const;

function Keterangan({ s }: { s: StatusSetoran }) {
  if (s.tahap === "hitung") return <p className="mt-1 text-sm">Setor sebelum <b>{tgl(s.jatuh_tempo)}</b> ({s.sisa_hari} hari lagi).</p>;
  if (s.tahap === "terlambat")
    return <p className="mt-1 text-sm text-red-600">Terlambat. Toleransi sampai <b>{tgl(s.batas)}</b> ({s.sisa_hari} hari lagi).</p>;
  if (s.tahap === "kunci")
    return <p className="mt-1 text-sm text-red-600">{s.kunci_aktif ? "Toleransi habis." : "Toleransi habis (penguncian belum diberlakukan selama masa pemantauan)."}</p>;
  return <p className="mt-1 text-sm text-slate-500">Hitung mundur {HARI_TEMPO} hari dimulai saat belum disetor mencapai {rupiah(BATAS_TAGIH)}.</p>;
}

// Kartu tagihan setoran + form bukti transfer + riwayat. Hanya pemilik yang boleh mengirim.
export default function Tagihan({ s, riwayat, usahaId, boleh }: { s: StatusSetoran; riwayat: SetoranTransfer[]; usahaId: string; boleh: boolean }) {
  return (
    <section className="kartu mt-4 p-5">
      <h2 className="judul-bagian">Setoran ke Tigs</h2>
      <p className="mt-3 text-sm text-slate-500">Belum disetor</p>
      <p className="text-2xl font-semibold tabular-nums">{rupiah(s.terutang)}</p>
      <Keterangan s={s} />
      {boleh ? <FormBayar usahaId={usahaId} terutang={s.terutang} menunggu={s.menunggu} /> : <p className="mt-3 text-sm text-slate-500">Hanya pemilik yang bisa mengirim setoran.</p>}
      {riwayat.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          {riwayat.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 text-sm">
              <span>
                <span className="font-medium tabular-nums">{rupiah(r.jumlah)}</span>
                <span className="ml-2 text-xs text-slate-400">{tgl(r.created_at)}</span>
                {r.catatan && <span className="block text-xs text-red-600">{r.catatan}</span>}
              </span>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${WARNA[r.status]}`}>{LABEL[r.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
