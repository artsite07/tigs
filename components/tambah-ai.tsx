"use client";

import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { tambahProdukMassal } from "@/app/dashboard/produk/actions";
import { bacaHasilAi, PROMPT_AI } from "@/lib/impor-produk";
import { rupiah } from "@/lib/pesanan";
import { labelDiskon } from "@/lib/produk";

export default function TambahAi({ namaAda, onTutup }: { namaAda: string[]; onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [tersalin, setTersalin] = useState(false);
  const [isi, setIsi] = useState("");
  const [sibuk, mulai] = useTransition();

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  const ada = useMemo(() => new Set(namaAda.map((n) => n.toLowerCase())), [namaAda]);
  const hasil = useMemo(() => (isi.trim() ? bacaHasilAi(isi) : null), [isi]);
  const baru = hasil?.items.filter((i) => !ada.has(i.nama.toLowerCase())) ?? [];

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(PROMPT_AI);
    } catch {
      // cadangan kalau Clipboard API diblokir
      const t = document.createElement("textarea");
      t.value = PROMPT_AI;
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setTersalin(true);
    setTimeout(() => setTersalin(false), 2500);
  };

  const kirim = () =>
    mulai(async () => {
      const h = await tambahProdukMassal(baru);
      if (h.error) notif.gagal(h.error);
      else {
        notif.sukses(`${baru.length} produk ditambahkan`);
        onTutup();
      }
    });

  useKunciScroll();
  const luar = useTutupLuar(onTutup, sibuk);

  return (
    <dialog
      ref={dlg}
      aria-labelledby="judul-tambah-ai"
      onCancel={(e) => e.preventDefault()}
      {...luar}
      className="modal-masuk lembar max-w-lg"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="judul-tambah-ai" className="text-lg font-semibold tracking-tight">Tambah dengan AI</h2>
          <button type="button" onClick={onTutup} disabled={sibuk} aria-label="Tutup" className="tutup">
            ×
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4">
          <section>
            <h3 className="text-sm font-medium"><span className="mr-2 inline-flex size-5 items-center justify-center rounded-full aksen-bg text-xs text-white">1</span>Salin prompt</h3>
            <p className="mt-1 text-sm text-slate-500">
              Tempel di AI favorit Anda (ChatGPT, Gemini, Claude, dan lain-lain), lalu lampirkan foto atau teks menu.
            </p>
            <button type="button" onClick={salin} className="mt-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-(--aksen) hover:bg-slate-50">
              {tersalin ? "Tersalin ✓" : "Salin prompt"}
            </button>
          </section>

          <section>
            <h3 className="text-sm font-medium"><span className="mr-2 inline-flex size-5 items-center justify-center rounded-full aksen-bg text-xs text-white">2</span>Tempel hasilnya</h3>
            <textarea
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              rows={6}
              placeholder='[{"nama": "Nasi Goreng", "harga": 20000, ...}]'
              aria-label="Hasil dari AI"
              className="mt-2 w-full resize-y isian font-mono text-xs "
            />
          </section>

          {hasil && (
            <section aria-live="polite">
              {hasil.galat.length > 0 && (
                <ul className="mb-3 space-y-1 text-xs text-amber-700">
                  {hasil.galat.map((g) => <li key={g}>{g}</li>)}
                </ul>
              )}
              {hasil.items.length > 0 && (
                <>
                  <p className="text-sm font-medium">
                    {baru.length} produk akan ditambahkan
                    {hasil.items.length > baru.length && <span className="font-normal text-slate-500"> · {hasil.items.length - baru.length} sudah ada</span>}
                  </p>
                  <ul className="mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200">
                    {hasil.items.map((i) => {
                      const sudah = ada.has(i.nama.toLowerCase());
                      return (
                        <li key={i.nama} className={`flex items-center justify-between gap-3 px-3 py-2 text-sm ${sudah ? "text-slate-400" : ""}`}>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{i.nama}</p>
                            <p className="text-xs text-slate-500">
                              {i.kategori}
                              {i.varian.length > 0 && ` · ${i.varian.length} varian`}
                              {i.diskon_tipe && i.diskon_nilai && ` · diskon ${labelDiskon(i.diskon_tipe, i.diskon_nilai)}`}
                            </p>
                          </div>
                          <span className="shrink-0 tabular-nums">{sudah ? "Sudah ada" : rupiah(i.harga)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </section>
          )}
        </div>

        <div className="border-t border-slate-100 px-5 py-3">
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onTutup} disabled={sibuk} className="rounded-full px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
              Batal
            </button>
            <button type="button" onClick={kirim} disabled={sibuk || baru.length === 0} className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {sibuk ? "Menambahkan..." : baru.length ? `Tambah ${baru.length} produk` : "Tambah"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
