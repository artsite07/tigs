"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { aturTersedia, aturTersediaBanyak, hapusBanyak, hapusProduk } from "@/app/dashboard/produk/actions";
import { rupiah } from "@/lib/pesanan";
import { hargaSetelahDiskon, labelDiskon, urlGambar, type Produk } from "@/lib/produk";
import FormProduk from "./form-produk";
import TambahAi from "./tambah-ai";

const itemMenu = "block w-full px-4 py-2 text-left text-sm hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-transparent";
const tombolBar = "rounded-full px-3 py-1.5 text-sm font-medium disabled:opacity-40";

export default function DaftarProduk({ data, pemilikId }: { data: Produk[]; pemilikId: string }) {
  const [cari, setCari] = useState("");
  const [edit, setEdit] = useState<Produk | "baru" | null>(null);
  const [ai, setAi] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pilih, setPilih] = useState<Set<string> | null>(null); // null = bukan mode pilih
  const [sibuk, mulai] = useTransition();
  const wadahMenu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const luar = (e: MouseEvent) => {
      if (!wadahMenu.current?.contains(e.target as Node)) setMenu(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", luar);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", luar);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const kategori = [...new Set(data.map((p) => p.kategori))];
  const tampil = data.filter((p) => p.nama.toLowerCase().includes(cari.trim().toLowerCase()));

  const jalankan = (aksi: () => Promise<{ error: string | null }>, pesan: string, sesudah?: () => void) =>
    mulai(async () => {
      const { error } = await aksi();
      if (error) notif.gagal(`Gagal: ${error}`);
      else {
        notif.sukses(pesan);
        sesudah?.();
      }
    });

  // hanya hitung id yang masih ada (produk bisa hilang setelah refresh)
  const ada = new Set(data.map((p) => p.id));
  const terpilih = pilih ? [...pilih].filter((id) => ada.has(id)) : [];
  const semuaTampil = tampil.length > 0 && tampil.every((p) => pilih?.has(p.id));

  const ubahPilih = (id: string) =>
    setPilih((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Produk</h1>
          <p className="mt-1 text-sm text-slate-500">Menu dan harga. Tandai habis kalau stok kosong.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button onClick={() => setEdit("baru")} className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white">
            Tambah produk
          </button>
          <div ref={wadahMenu} className="relative">
            <button
              type="button"
              onClick={() => setMenu((m) => !m)}
              aria-label="Menu lainnya"
              aria-haspopup="menu"
              aria-expanded={menu}
              className="flex size-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                <circle cx="12" cy="5" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="12" cy="19" r="1.8" />
              </svg>
            </button>
            {menu && (
              <div role="menu" className="absolute right-0 z-10 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-lg">
                <button
                  role="menuitem"
                  disabled={data.length === 0}
                  onClick={() => {
                    setMenu(false);
                    setPilih(new Set());
                  }}
                  className={itemMenu}
                >
                  Pilih produk
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    setAi(true);
                  }}
                  className={itemMenu}
                >
                  Tambah dengan AI
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {edit && (
        <FormProduk
          pemilikId={pemilikId}
          key={edit === "baru" ? "baru" : edit.id}
          p={edit === "baru" ? null : edit}
          kategori={kategori}
          onTutup={() => setEdit(null)}
        />
      )}

      {ai && <TambahAi namaAda={data.map((p) => p.nama)} onTutup={() => setAi(false)} />}

      {pilih && (
        <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2 rounded-2xl bg-lembut px-4 py-2.5">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={semuaTampil}
              onChange={() => setPilih(semuaTampil ? new Set() : new Set(tampil.map((p) => p.id)))}
              className="size-4"
            />
            Pilih semua
          </label>
          <span className="text-sm text-slate-500">{terpilih.length} dipilih</span>
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <button
              disabled={sibuk || !terpilih.length}
              onClick={() => jalankan(() => aturTersediaBanyak(terpilih, true), `${terpilih.length} produk ditandai tersedia`, () => setPilih(new Set()))}
              className={`${tombolBar} text-emerald-700 hover:bg-emerald-100`}
            >
              Tersedia
            </button>
            <button
              disabled={sibuk || !terpilih.length}
              onClick={() => jalankan(() => aturTersediaBanyak(terpilih, false), `${terpilih.length} produk ditandai habis`, () => setPilih(new Set()))}
              className={`${tombolBar} text-amber-700 hover:bg-amber-100`}
            >
              Habis
            </button>
            <button
              disabled={sibuk || !terpilih.length}
              onClick={() => confirm(`Hapus ${terpilih.length} produk? Tindakan ini tidak bisa dibatalkan.`) && jalankan(() => hapusBanyak(terpilih), `${terpilih.length} produk dihapus`, () => setPilih(new Set()))}
              className={`${tombolBar} text-red-600 hover:bg-red-100`}
            >
              Hapus
            </button>
            <button onClick={() => setPilih(null)} className={`${tombolBar} text-slate-600 hover:brightness-95`}>
              Selesai
            </button>
          </div>
        </div>
      )}

      <input
        type="search"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        placeholder="Cari produk"
        aria-label="Cari produk"
        className={`${pilih ? "mt-3" : "mt-6"} w-full isian `}
      />

      {tampil.length === 0 && (
        <p className="mt-10 text-center text-sm text-slate-500">
          {data.length ? "Tidak ada produk yang cocok." : "Belum ada produk. Tambahkan menu pertama."}
        </p>
      )}

      {kategori.map((k) => {
        const isi = tampil.filter((p) => p.kategori === k);
        if (!isi.length) return null;
        return (
          <section key={k} className="mt-6">
            <h2 className="judul-bagian mb-3 px-2">{k}</h2>
            <ul className="space-y-3">
              {isi.map((p) => (
                <li
                  key={p.id}
                  onClick={pilih ? () => ubahPilih(p.id) : undefined}
                  className={`kartu flex flex-wrap items-center gap-x-3 gap-y-2 p-3 pr-4 ${pilih ? "cursor-pointer hover:bg-slate-50" : ""} ${pilih?.has(p.id) ? "bg-lembut" : ""}`}
                >
                  {pilih && (
                    <input
                      type="checkbox"
                      checked={pilih.has(p.id)}
                      onChange={() => ubahPilih(p.id)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Pilih ${p.nama}`}
                      className="size-4 shrink-0"
                    />
                  )}
                  <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-lg font-semibold text-slate-400">
                    {p.gambar_path ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={urlGambar(p.gambar_path)!} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      p.nama.trim()[0]?.toUpperCase()
                    )}
                  </div>
                  <div className="min-w-40 flex-1">
                    <p className={`font-medium ${p.tersedia && p.tampil ? "" : "text-slate-400"}`}>
                      {p.nama}
                      {!p.tampil && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 align-middle text-xs font-medium text-slate-500">Sembunyi</span>}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 text-sm tabular-nums text-slate-500">
                      {p.diskon_tipe && p.diskon_nilai ? (
                        <>
                          <span className="font-medium text-slate-900">{rupiah(hargaSetelahDiskon(p.harga, p.diskon_tipe, p.diskon_nilai))}</span>
                          <span className="line-through">{rupiah(p.harga)}</span>
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">-{labelDiskon(p.diskon_tipe, p.diskon_nilai)}</span>
                        </>
                      ) : (
                        rupiah(p.harga)
                      )}
                      {p.varian.length > 0 && <span className="text-xs text-slate-400">· {p.varian.length} varian</span>}
                    </p>
                  </div>
                  {pilih ? (
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${p.tersedia ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {p.tersedia ? "Tersedia" : "Habis"}
                    </span>
                  ) : (
                    <>
                      <button
                        disabled={sibuk}
                        onClick={() => jalankan(() => aturTersedia(p.id, !p.tersedia), p.tersedia ? `${p.nama} ditandai habis` : `${p.nama} ditandai tersedia`)}
                        title="Klik untuk mengubah"
                        className={`rounded-full px-3 py-1 text-xs font-medium ${p.tersedia ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
                      >
                        {p.tersedia ? "Tersedia" : "Habis"}
                      </button>
                      <button onClick={() => setEdit(p)} className="text-sm font-medium text-(--aksen)">Ubah</button>
                      <button
                        disabled={sibuk}
                        onClick={() => confirm(`Hapus ${p.nama}?`) && jalankan(() => hapusProduk(p.id), `${p.nama} dihapus`)}
                        className="text-sm font-medium text-red-600"
                      >
                        Hapus
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
