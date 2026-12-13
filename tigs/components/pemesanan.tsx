"use client";

import Link from "next/link";
import PantauPesanan, { useRiwayatPesanan } from "./pantau-pesanan";
import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { useState, useTransition } from "react";
import { kirimPesanan } from "@/app/pesan/[id]/actions";
import { notif } from "@/components/notifikasi";
import { useAksen } from "./warna-logo";
import { rupiah } from "@/lib/pesanan";
import { hargaSetelahDiskon, labelDiskon, urlGambar, type TipeDiskon } from "@/lib/produk";

type VarianMenu = { id: string; nama: string; harga: number | null; gambar_path: string | null };
type ProdukMenu = {
  id: string;
  nama: string;
  kategori: string;
  harga: number;
  gambar_path?: string | null;
  diskon_tipe?: TipeDiskon | null;
  diskon_nilai?: number | null;
  varian?: VarianMenu[];
};
export type DataMenu = {
  meja: string;
  usaha: { nama: string; logo_path: string | null } | null;
  biaya_admin: number; // dibayar pelanggan per pesanan, 0 jika ditanggung toko
  produk: ProdukMenu[];
};

const asli = (p: ProdukMenu, v: VarianMenu | null) => v?.harga ?? p.harga;
const jual = (p: ProdukMenu, v: VarianMenu | null) => hargaSetelahDiskon(asli(p, v), p.diskon_tipe ?? null, p.diskon_nilai ?? null);
const kunci = (p: ProdukMenu, v: VarianMenu | null) => `${p.id}:${v?.id ?? ""}`;

function Gambar({ path, nama, ukuran }: { path: string | null | undefined; nama: string; ukuran: string }) {
  return (
    <div className={`${ukuran} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-lg font-semibold text-slate-400`}>
      {path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={urlGambar(path)!} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        nama.trim()[0]?.toUpperCase()
      )}
    </div>
  );
}

function Harga({ p, v, mulai }: { p: ProdukMenu; v: VarianMenu | null; mulai?: boolean }) {
  const a = asli(p, v);
  const j = jual(p, v);
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm tabular-nums text-slate-500">
      {mulai && <span className="text-xs">Mulai</span>}
      <span className={j < a ? "font-medium text-slate-900" : ""}>{rupiah(j)}</span>
      {j < a && <span className="text-xs line-through">{rupiah(a)}</span>}
      {p.diskon_tipe && p.diskon_nilai ? (
        <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">-{labelDiskon(p.diskon_tipe, p.diskon_nilai)}</span>
      ) : null}
    </p>
  );
}

function Jumlah({ n, ubah }: { n: number; ubah: (n: number) => void }) {
  const t = "flex size-8 items-center justify-center rounded-full text-lg leading-none transition active:scale-90 disabled:opacity-40";
  return (
    <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1">
      <button type="button" aria-label="Kurangi" onClick={() => ubah(n - 1)} className={`${t} bg-white text-slate-700 shadow-sm`}>−</button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums">{n}</span>
      <button type="button" aria-label="Tambah" onClick={() => ubah(n + 1)} disabled={n >= 99} className={`${t} aksen-bg`}>+</button>
    </div>
  );
}

export default function Pemesanan({ mejaId, menu, logo, kembali, aksiKanan }: { mejaId: string; menu: DataMenu; logo: string | null; kembali?: { href: string; label: string }; aksiKanan?: React.ReactNode }) {
  const [keranjang, setKeranjang] = useState<Record<string, number>>({});
  const [pilihId, setPilihId] = useState<string | null>(null); // produk yang lembar variannya terbuka
  const [catatan, setCatatan] = useState("");
  const [buka, setBuka] = useState(false);
  const [rincian, setRincian] = useState(false);
  const [selesai, setSelesai] = useState<{ nomor: number; total: number; biaya: number } | null>(null);
  const [mengirim, kirim] = useTransition();
  const aksen = useAksen(logo);
  const gaya = { "--aksen": aksen[0], "--aksen2": aksen[1], "--aksen3": aksen[2] } as React.CSSProperties;
  const [menuKat, setMenuKat] = useState(false);
  const riwayat = useRiwayatPesanan(mejaId);
  useKunciScroll(buka || pilihId !== null);
  const luarPilih = useTutupLuar(() => setPilihId(null));
  const luarBuka = useTutupLuar(() => setBuka(false), mengirim);

  const usaha = menu.usaha?.nama ?? "Tigs";
  const kategori = [...new Set(menu.produk.map((p) => p.kategori))];
  const baris = menu.produk
    .flatMap((p) => (p.varian?.length ? p.varian : [null]).map((v) => ({ key: kunci(p, v), p, v, n: keranjang[kunci(p, v)] ?? 0 })))
    .filter((b) => b.n > 0);
  const jumlahItem = baris.reduce((a, b) => a + b.n, 0);
  const total = baris.reduce((a, b) => a + b.n * jual(b.p, b.v), 0);
  const produkPilih = menu.produk.find((p) => p.id === pilihId) ?? null;
  const biaya = menu.biaya_admin ?? 0;
  const bayar = total + (jumlahItem > 0 ? biaya : 0);

  const atur = (id: string, n: number) =>
    setKeranjang((k) => {
      const baru = { ...k };
      if (n <= 0) delete baru[id];
      else baru[id] = Math.min(n, 99);
      return baru;
    });

  const pesan = () => {
    kirim(async () => {
      const h = await kirimPesanan(mejaId, baris.map((b) => ({ produk_id: b.p.id, varian_id: b.v?.id ?? null, jumlah: b.n })), catatan);
      if (h.error || h.nomor === undefined) return notif.gagal(h.error ?? "Gagal mengirim pesanan.");
      if (h.id) riwayat.simpan(h.id);
      notif.sukses("Pesanan terkirim");
      setSelesai({ nomor: h.nomor, total: h.total ?? total, biaya: h.biaya_admin ?? 0 });
      setKeranjang({});
      setCatatan("");
      setBuka(false);
    });
  };

  // hanya kategori yang punya nama; tanpa itu tombol Menu tidak muncul
  const daftarKat = kategori
    .map((k, i) => ({ k, i, n: menu.produk.filter((p) => p.kategori === k).length }))
    .filter((x) => x.k.trim() !== "");
  const ke = (i: number) => {
    setMenuKat(false);
    document.getElementById(`kat-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // "Meja 1" → tempat "Meja", nomor "1" (tanpa angka di belakang: hanya nama)
  const cocok = /^(.*?)\s*(\d+)$/.exec(menu.meja.trim());
  const namaTempat = cocok && cocok[1] ? cocok[1] : menu.meja;
  const nomorTempat = cocok && cocok[1] ? cocok[2] : null;

  // tidak fixed: ikut tergulung bersama halaman
  const kepala = (
    <header className="relative flex flex-col items-center px-4 pt-8 pb-4 text-center">
      {aksiKanan && <div className="absolute top-4 right-4">{aksiKanan}</div>}
      {kembali && (
        <Link href={kembali.href} className="absolute top-4 left-4 rounded-full bg-slate-100 px-4 py-1.5 text-sm font-medium text-slate-600 transition active:scale-95">
          ‹ {kembali.label}
        </Link>
      )}
      {logo && (
        <div className="aksen-bg rounded-full p-[3px] shadow-lg shadow-slate-900/15">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" className="size-24 rounded-full border-4 border-white bg-white object-cover" />
        </div>
      )}
      <p className="mt-4 text-2xl font-semibold leading-tight tracking-tight">{usaha}</p>
      <div className="mt-4 flex items-stretch divide-x divide-slate-200 rounded-full bg-[color-mix(in_srgb,var(--aksen)_9%,white)]">
        <div className="px-6 py-2">
          <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">Tempat</p>
          <p className="text-base font-semibold">{namaTempat}</p>
        </div>
        {nomorTempat && (
          <div className="px-6 py-2">
            <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">Nomor</p>
            <p className="text-base font-semibold tabular-nums">{nomorTempat}</p>
          </div>
        )}
      </div>
    </header>
  );

  if (selesai) {
    return (
      <div className="flex flex-1 flex-col bg-white text-slate-900" style={gaya}>
        {kepala}
        <PantauPesanan ids={riwayat.ids} usaha={usaha} logo={logo} palet={aksen} />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</div>
          <h1 className="mt-4 text-xl font-semibold">Pesanan diterima</h1>
          <p className="mt-1 text-sm text-slate-500">Nomor pesanan Anda</p>
          <p className="mt-2 rounded-full bg-slate-100 px-8 py-2 text-4xl font-bold tracking-tight">#{selesai.nomor}</p>
          <p className="mt-4 text-sm text-slate-600">
            {menu.meja} · Total {rupiah(selesai.total + selesai.biaya)}
          </p>
          {selesai.biaya > 0 && <p className="text-xs text-slate-400">Termasuk layanan Tigs {rupiah(selesai.biaya)}</p>}
          <p className="mt-1 text-sm text-slate-500">Mohon tunggu, pesanan sedang disiapkan.</p>
          <button onClick={() => setSelesai(null)} className="mt-8 rounded-full aksen-bg px-7 py-3 text-sm font-medium text-white shadow-lg shadow-black/15 transition active:scale-95">
            Pesan lagi
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-white text-slate-900" style={gaya}>
      {kepala}
      <PantauPesanan ids={riwayat.ids} usaha={usaha} logo={logo} palet={aksen} />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-32 pt-4">
        {biaya > 0 && <p className="mx-auto mb-5 w-fit rounded-full bg-[color-mix(in_srgb,var(--aksen)_9%,white)] px-4 py-1.5 text-center text-xs text-slate-600">Layanan Tigs {rupiah(biaya)} per pesanan.</p>}
        {menu.produk.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">Menu belum tersedia.</p>
        ) : (
          kategori.map((k, i) => (
            <section key={k} id={`kat-${i}`} className="mb-6 scroll-mt-4">
              {k.trim() !== "" && (
                <h2 className="mb-3 flex items-center gap-2 px-2 text-sm font-semibold tracking-wide text-(--aksen) uppercase">
                  <span className="aksen-bg size-2 rounded-full" />
                  {k}
                </h2>
              )}
              <ul className="space-y-3">
                {menu.produk
                  .filter((p) => p.kategori === k)
                  .map((p) => {
                    const vs = p.varian ?? [];
                    const termurah = vs.length ? vs.reduce((m, v) => (jual(p, v) < jual(p, m) ? v : m)) : null;
                    const beda = vs.length > 1 && new Set(vs.map((v) => jual(p, v))).size > 1;
                    const n = vs.length ? baris.filter((x) => x.p.id === p.id).reduce((a, x) => a + x.n, 0) : keranjang[kunci(p, null)] ?? 0;
                    return (
                      <li key={p.id} className="flex items-center gap-3 rounded-3xl bg-white p-3 pr-4 shadow-sm ring-1 shadow-slate-200/70 ring-slate-100">
                        <Gambar path={p.gambar_path} nama={p.nama} ukuran="size-16" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-tight">{p.nama}</p>
                          <Harga p={p} v={termurah} mulai={beda} />
                          {vs.length > 0 && <p className="mt-0.5 text-xs text-slate-400">{vs.length} varian</p>}
                        </div>
                        {vs.length ? (
                          <button onClick={() => setPilihId(p.id)} className="rounded-full aksen-bg px-5 py-2 text-sm font-medium transition active:scale-95">
                            {n > 0 ? `Pilih · ${n}` : "Pilih"}
                          </button>
                        ) : n === 0 ? (
                          <button onClick={() => atur(kunci(p, null), 1)} className="rounded-full aksen-bg px-5 py-2 text-sm font-medium transition active:scale-95">
                            Tambah
                          </button>
                        ) : (
                          <Jumlah n={n} ubah={(x) => atur(kunci(p, null), x)} />
                        )}
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))
        )}
      </main>

      {jumlahItem > 0 && !buka && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button onClick={() => setBuka(true)} className="pointer-events-auto mx-auto flex w-full max-w-xl items-center justify-between rounded-full aksen-bg py-3.5 pr-6 pl-6 text-white shadow-xl shadow-black/25 transition active:scale-[0.98]">
            <span className="text-sm font-medium">{jumlahItem} item · Lihat pesanan</span>
            <span className="font-semibold">{rupiah(bayar)}</span>
          </button>
        </div>
      )}

      {daftarKat.length > 0 && !buka && !produkPilih && (
        <>
          {menuKat && <div className="fixed inset-0 z-[6]" onClick={() => setMenuKat(false)} aria-hidden />}
          <div
            className="fixed right-4 z-[7] flex flex-col items-end gap-3"
            style={{ bottom: `calc(env(safe-area-inset-bottom) + ${jumlahItem > 0 ? "6.25rem" : "1.5rem"})` }}
          >
            {menuKat && (
              <ul role="menu" className="menu-masuk max-h-[50vh] w-56 overflow-y-auto rounded-3xl bg-white p-2 shadow-2xl ring-1 shadow-black/15 ring-slate-100">
                {daftarKat.map((x) => (
                  <li key={x.i} role="none">
                    <button
                      role="menuitem"
                      onClick={() => ke(x.i)}
                      className="flex w-full items-center justify-between gap-3 rounded-full px-4 py-2.5 text-left text-sm font-medium transition hover:bg-slate-50 active:scale-[0.98]"
                    >
                      <span className="truncate">{x.k}</span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 text-xs text-slate-500 tabular-nums">{x.n}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setMenuKat((m) => !m)}
              aria-label="Menu kategori"
              aria-haspopup="menu"
              aria-expanded={menuKat}
              className="aksen-bg flex size-16 flex-col items-center justify-center gap-0.5 rounded-full shadow-xl shadow-black/25 transition active:scale-90"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h10" />
              </svg>
              <span className="text-[11px] leading-none font-semibold">Menu</span>
            </button>
          </div>
        </>
      )}

      {produkPilih && (
        <div className="latar-masuk fixed inset-0 z-20 flex items-end overscroll-contain bg-slate-900/40" {...luarPilih}>
          <div
            role="dialog"
            aria-label={`Pilih varian ${produkPilih.nama}`}
            onClick={(e) => e.stopPropagation()}
            className="modal-masuk mx-auto flex max-h-[85vh] w-full max-w-xl flex-col rounded-t-[2rem] bg-white"
          >
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between px-6 pt-4">
              <h2 className="text-lg font-semibold">{produkPilih.nama}</h2>
              <button onClick={() => setPilihId(null)} aria-label="Tutup" className="flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <ul className="mt-3 divide-y divide-slate-100 overflow-y-auto overscroll-contain px-6">
              {(produkPilih.varian ?? []).map((v) => {
                const k = kunci(produkPilih, v);
                const n = keranjang[k] ?? 0;
                return (
                  <li key={v.id} className="flex items-center gap-3 py-3">
                    <Gambar path={v.gambar_path ?? produkPilih.gambar_path} nama={v.nama} ukuran="size-12" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-tight">{v.nama}</p>
                      <Harga p={produkPilih} v={v} />
                    </div>
                    {n === 0 ? (
                      <button onClick={() => atur(k, 1)} className="rounded-full aksen-bg px-5 py-2 text-sm font-medium transition active:scale-95">
                        Tambah
                      </button>
                    ) : (
                      <Jumlah n={n} ubah={(x) => atur(k, x)} />
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <button onClick={() => setPilihId(null)} className="w-full rounded-full aksen-bg py-3.5 font-medium text-white transition active:scale-[0.98]">
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {buka && (
        <div className="latar-masuk fixed inset-0 z-10 flex items-end overscroll-contain bg-slate-900/40" {...luarBuka}>
          <div
            role="dialog"
            aria-label="Pesanan Anda"
            onClick={(e) => e.stopPropagation()}
            className="modal-masuk mx-auto flex max-h-[90vh] w-full max-w-xl flex-col rounded-t-[2rem] bg-white"
          >
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between px-6 pt-4">
              <h2 className="text-lg font-semibold">Pesanan Anda · {menu.meja}</h2>
              <button onClick={() => setBuka(false)} disabled={mengirim} aria-label="Tutup" className="flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90 disabled:opacity-50">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <ul className="mt-3 divide-y divide-slate-100 overflow-y-auto overscroll-contain px-6">
              {baris.map((x) => (
                <li key={x.key} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-tight">{x.p.nama}</p>
                    {x.v && <p className="text-xs text-slate-500">{x.v.nama}</p>}
                    <p className="text-xs text-slate-500">{rupiah(jual(x.p, x.v) * x.n)}</p>
                  </div>
                  <Jumlah n={x.n} ubah={(n) => atur(x.key, n)} />
                </li>
              ))}
            </ul>
            <div className="px-6 pt-3">
              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                maxLength={300}
                rows={2}
                placeholder="Catatan (opsional), misalnya tidak pedas"
                aria-label="Catatan"
                className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-(--aksen) focus:bg-white"
              />
            </div>
            <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {biaya > 0 && rincian && (
                <div className="mb-2 space-y-1 text-sm text-slate-500">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{rupiah(total)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Layanan Tigs</span>
                    <span>{rupiah(biaya)}</span>
                  </div>
                </div>
              )}
              <div className="mb-3 flex items-baseline justify-between text-sm">
                <span className="text-slate-500">Total</span>
                <span className="text-base font-semibold">{rupiah(bayar)}</span>
              </div>
              {biaya > 0 && (
                <button
                  type="button"
                  onClick={() => setRincian((r) => !r)}
                  aria-expanded={rincian}
                  className="-mt-1 mb-3 text-sm font-medium text-(--aksen)"
                >
                  {rincian ? "Sembunyikan rincian" : "Lihat rincian"}
                </button>
              )}
              <button onClick={pesan} disabled={mengirim || jumlahItem === 0} className="w-full rounded-full aksen-bg py-3.5 font-medium text-white transition active:scale-[0.98] disabled:opacity-50">
                {mengirim ? "Mengirim..." : "Kirim pesanan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
