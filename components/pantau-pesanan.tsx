"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { notif } from "@/components/notifikasi";
import { buatNota, type DataNota } from "@/lib/nota";
import type { Palet } from "./warna-logo";
import { jam, rupiah, type Status } from "@/lib/pesanan";

type ItemPantau = { nama: string; harga: number; jumlah: number; catatan: string | null };
type Pantau = {
  id: string;
  nomor: number;
  status: Status;
  catatan: string | null;
  total: number;
  biaya_admin: number;
  dibuat: string;
  diubah: string;
  meja: string | null;
  item: ItemPantau[];
};

const AKTIF: Status[] = ["baru", "diproses", "siap"];
const BATAS_HARI = 2; // sama dengan lacak_pesanan di SQL
const POLA_MS = 6000;

// ---- daftar id pesanan milik perangkat ini (per tempat) ----
type Simpanan = { id: string; t: number }[];
const kunci = (mejaId: string) => `pesanan:${mejaId}`;

function baca(mejaId: string): Simpanan {
  try {
    const x = JSON.parse(localStorage.getItem(kunci(mejaId)) ?? "[]");
    const batas = Date.now() - BATAS_HARI * 864e5;
    return Array.isArray(x) ? x.filter((i) => typeof i?.id === "string" && i.t > batas).slice(-20) : [];
  } catch {
    return [];
  }
}

export function useRiwayatPesanan(mejaId: string) {
  const [daftar, setDaftar] = useState<Simpanan>([]);

  useEffect(() => {
    queueMicrotask(() => setDaftar(baca(mejaId)));
  }, [mejaId]);

  const simpan = useCallback(
    (id: string) => {
      const baru = [...baca(mejaId).filter((i) => i.id !== id), { id, t: Date.now() }].slice(-20);
      try {
        localStorage.setItem(kunci(mejaId), JSON.stringify(baru));
      } catch {}
      setDaftar(baru);
    },
    [mejaId],
  );

  return { ids: daftar.map((i) => i.id), simpan };
}

// ---- tampilan ----
const UI: Record<Status, { label: string; badge: string; titik: string; ket: string }> = {
  baru: { label: "Menunggu", badge: "bg-slate-100 text-slate-700", titik: "bg-slate-400", ket: "Pesanan sudah masuk, menunggu diterima toko." },
  diproses: { label: "Diproses", badge: "bg-amber-50 text-amber-700", titik: "bg-amber-500", ket: "Pesanan sedang disiapkan." },
  siap: { label: "Siap diantar", badge: "bg-emerald-50 text-emerald-700", titik: "bg-emerald-500", ket: "Pesanan sudah siap dan segera diantar." },
  selesai: { label: "Selesai", badge: "bg-slate-100 text-slate-600", titik: "bg-slate-300", ket: "Pesanan selesai. Terima kasih!" },
  batal: { label: "Dibatalkan", badge: "bg-red-50 text-red-600", titik: "bg-red-400", ket: "Pesanan dibatalkan oleh toko." },
};

const LANGKAH: { s: Status; judul: string }[] = [
  { s: "baru", judul: "Pesanan diterima" },
  { s: "diproses", judul: "Sedang diproses" },
  { s: "siap", judul: "Siap diantar" },
  { s: "selesai", judul: "Selesai" },
];

const Ikon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

function Lencana({ s }: { s: Status }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${UI[s].badge}`}>{UI[s].label}</span>;
}

function Isi({ p }: { p: Pantau }) {
  const subtotal = p.item.reduce((a, i) => a + i.harga * i.jumlah, 0);
  return (
    <>
      <h3 className="mt-6 text-sm font-semibold">Yang dipesan</h3>
      <ul className="mt-2 divide-y divide-slate-100">
        {p.item.map((i, n) => (
          <li key={n} className="flex items-start gap-3 py-2.5 text-sm">
            <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 px-1.5 text-xs font-semibold tabular-nums">{i.jumlah}×</span>
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-medium">{i.nama}</p>
              {i.catatan && <p className="text-xs text-slate-500">{i.catatan}</p>}
            </div>
            <span className="shrink-0 tabular-nums text-slate-600">{rupiah(i.harga * i.jumlah)}</span>
          </li>
        ))}
      </ul>

      {p.catatan && (
        <p className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <span className="font-medium text-slate-700">Catatan: </span>
          {p.catatan}
        </p>
      )}

      <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-500">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="tabular-nums">{rupiah(subtotal)}</span>
        </div>
        {p.biaya_admin > 0 && (
          <div className="flex justify-between">
            <span>Layanan Tigs</span>
            <span className="tabular-nums">{rupiah(p.biaya_admin)}</span>
          </div>
        )}
        <div className="flex items-baseline justify-between pt-1 text-slate-900">
          <span>Total</span>
          <span className="text-lg font-semibold tabular-nums">{rupiah(p.total + p.biaya_admin)}</span>
        </div>
      </div>
    </>
  );
}

function Detail({ p }: { p: Pantau }) {
  const idx = LANGKAH.findIndex((l) => l.s === p.status);
  const batal = p.status === "batal";

  return (
    <div className="overflow-y-auto overscroll-contain px-6 pb-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tracking-tight">#{p.nomor}</p>
          <p className="text-sm text-slate-500">
            {p.meja ? `${p.meja} · ` : ""}dipesan {jam(p.dibuat)}
          </p>
        </div>
        <Lencana s={p.status} />
      </div>

      {batal ? (
        <p className="mt-5 rounded-3xl bg-red-50 px-5 py-4 text-sm text-red-600">{UI.batal.ket}</p>
      ) : (
        <ol className="mt-5 rounded-3xl bg-slate-50 p-5">
          {LANGKAH.map((l, i) => {
            const lewat = i < idx;
            const kini = i === idx;
            const terakhir = i === LANGKAH.length - 1;
            return (
              <li key={l.s} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      lewat || (kini && l.s === "selesai")
                        ? "aksen-bg"
                        : kini
                          ? "aksen-bg ring-4 ring-[color-mix(in_srgb,var(--aksen)_22%,white)]"
                          : "bg-white text-slate-400 ring-1 ring-slate-200"
                    }`}
                  >
                    {lewat || (kini && l.s === "selesai") ? <Ikon d="M5 12.5l4.5 4.5L19 7.5" /> : i + 1}
                  </span>
                  {!terakhir && <span className={`my-1 w-0.5 flex-1 rounded-full ${lewat ? "aksen-bg" : "bg-slate-200"}`} />}
                </div>
                <div className={`min-w-0 ${terakhir ? "" : "pb-5"}`}>
                  <p className={`pt-1 text-sm font-semibold ${i > idx ? "text-slate-400" : ""}`}>{l.judul}</p>
                  {kini && <p className="mt-0.5 text-xs text-slate-500">{UI[l.s].ket}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <Isi p={p} />
    </div>
  );
}

function Nota({ p, usaha, logo, palet }: { p: Pantau; usaha: string; logo: string | null; palet: Palet }) {
  const [url, setUrl] = useState<string | null>(null);
  const [gagal, setGagal] = useState(false);

  const data: DataNota = {
    usaha,
    logo,
    palet,
    nomor: p.nomor,
    meja: p.meja,
    dibuat: p.dibuat,
    total: p.total,
    biayaAdmin: p.biaya_admin,
    catatan: p.catatan,
    item: p.item,
  };
  const kunciData = JSON.stringify(data); // efek hanya jalan ulang bila isi nota benar-benar berubah

  useEffect(() => {
    let batal = false;
    let objek: string | null = null;
    buatNota(JSON.parse(kunciData) as DataNota)
      .then((b) => {
        if (batal) return;
        objek = URL.createObjectURL(b);
        setUrl(objek);
      })
      .catch(() => {
        if (!batal) setGagal(true);
      });
    return () => {
      batal = true;
      if (objek) URL.revokeObjectURL(objek);
    };
  }, [kunciData]);

  const unduh = () => {
    if (!url) return;
    const nama = usaha.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tigs";
    const a = document.createElement("a");
    a.href = url;
    a.download = `nota-${nama}-${p.nomor}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="overflow-y-auto overscroll-contain px-6 pb-6">
      <div className="overflow-hidden rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={`Nota pesanan #${p.nomor}`} className="mx-auto w-full rounded-lg bg-white shadow-sm" />
        ) : gagal ? (
          <p className="py-10 text-center text-sm text-red-600">Nota gagal dibuat. Coba tutup dan buka lagi.</p>
        ) : (
          <div className="h-72 animate-pulse rounded-lg bg-slate-100" />
        )}
      </div>
      <button
        onClick={unduh}
        disabled={!url}
        className="aksen-bg mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-medium shadow-lg shadow-black/15 transition active:scale-[0.98] disabled:opacity-50"
      >
        <Ikon d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
        Unduh nota
      </button>
    </div>
  );
}

export default function PantauPesanan({ ids, usaha, logo, palet }: { ids: string[]; usaha: string; logo: string | null; palet: Palet }) {
  const [data, setData] = useState<Pantau[]>([]);
  const [buka, setBuka] = useState(false);
  const [pilihId, setPilihId] = useState<string | null>(null);
  const [galat, setGalat] = useState(false);
  const sebelum = useRef<Record<string, Status>>({});
  const kunciIds = ids.join(",");

  useKunciScroll(buka);
  const luar = useTutupLuar(() => setBuka(false));

  const muat = useCallback(async () => {
    if (!kunciIds) return;
    const { data: hasil, error } = await createClient().rpc("lacak_pesanan", { p_ids: kunciIds.split(",") });
    if (error || !Array.isArray(hasil)) {
      setGalat(true);
      return;
    }
    setGalat(false);
    const baru = hasil as Pantau[];
    // kabari bila status berubah sejak pembacaan sebelumnya
    for (const p of baru) {
      const lama = sebelum.current[p.id];
      if (lama && lama !== p.status) {
        const kata: Partial<Record<Status, string>> = { diproses: "sedang diproses", siap: "siap diantar", selesai: "selesai", batal: "dibatalkan" };
        if (kata[p.status]) (p.status === "batal" ? notif.gagal : notif.info)(`Pesanan #${p.nomor} ${kata[p.status]}`);
      }
      sebelum.current[p.id] = p.status;
    }
    setData(baru);
  }, [kunciIds]);

  // muat saat id berubah; ulangi selama ada pesanan aktif atau jendela terbuka; jeda saat tab tersembunyi
  const adaAktif = data.some((p) => AKTIF.includes(p.status));
  const perlu = buka || adaAktif || data.length === 0;
  useEffect(() => {
    if (!kunciIds) return;
    queueMicrotask(muat);
    if (!perlu) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") muat();
    }, POLA_MS);
    return () => clearInterval(t);
  }, [kunciIds, muat, perlu]);

  if (data.length === 0) return null;

  const aktif = data.filter((p) => AKTIF.includes(p.status));
  const terpilih = data.find((p) => p.id === pilihId) ?? null;
  const tutup = () => {
    setBuka(false);
    setPilihId(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label={`Pesanan saya, ${data.length} pesanan`}
        className="fixed right-4 z-[8] flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-3.5 text-sm font-semibold shadow-lg ring-1 shadow-slate-900/10 ring-slate-100 transition active:scale-95"
        style={{ top: "calc(env(safe-area-inset-top) + 0.75rem)" }}
      >
        {aktif.length > 0 && (
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
          </span>
        )}
        Pesanan
        <span className="aksen-bg flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs tabular-nums">{data.length}</span>
      </button>

      {buka && (
        <div className="latar-masuk fixed inset-0 z-20 flex items-end overscroll-contain bg-slate-900/40" {...luar}>
          <div role="dialog" aria-label="Pesanan saya" className="modal-masuk mx-auto flex max-h-[88vh] w-full max-w-xl flex-col rounded-t-[2rem] bg-white">
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between gap-3 px-6 pt-4 pb-3">
              <div className="flex min-w-0 items-center gap-2">
                {terpilih && (
                  <button onClick={() => setPilihId(null)} aria-label="Kembali ke daftar" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90">
                    <Ikon d="M15 5l-7 7 7 7" />
                  </button>
                )}
                <h2 className="truncate text-lg font-semibold">{terpilih ? (terpilih.status === "selesai" ? `Nota #${terpilih.nomor}` : "Pantau pesanan") : "Pesanan saya"}</h2>
              </div>
              <button onClick={tutup} aria-label="Tutup" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90">
                <Ikon d="M6 6l12 12M18 6L6 18" />
              </button>
            </div>

            {terpilih ? (
              terpilih.status === "selesai" ? (
                <Nota p={terpilih} usaha={usaha} logo={logo} palet={palet} />
              ) : (
                <Detail p={terpilih} />
              )
            ) : (
              <ul className="space-y-3 overflow-y-auto overscroll-contain px-6 pb-6">
                {data.map((p) => {
                  const n = p.item.reduce((a, i) => a + i.jumlah, 0);
                  return (
                    <li key={p.id}>
                      <button
                        onClick={() => setPilihId(p.id)}
                        className="flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-left shadow-sm ring-1 shadow-slate-200/70 ring-slate-100 transition active:scale-[0.98]"
                      >
                        <span className={`size-2.5 shrink-0 rounded-full ${UI[p.status].titik} ${AKTIF.includes(p.status) ? "animate-pulse" : ""}`} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">
                            #{p.nomor} <span className="text-sm font-normal text-slate-400">· {jam(p.dibuat)}</span>
                          </p>
                          <p className="mt-0.5 truncate text-sm text-slate-500">
                            {n} item · {rupiah(p.total + p.biaya_admin)}
                          </p>
                        </div>
                        <Lencana s={p.status} />
                        <span className="text-slate-300">
                          <Ikon d="M9 5l7 7-7 7" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="px-6 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-slate-400">
              {galat ? "Belum bisa memperbarui, mencoba lagi…" : terpilih?.status === "selesai" ? "Nota dibuat di perangkat Anda" : "Status diperbarui otomatis"}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
