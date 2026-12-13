"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { notif } from "@/components/notifikasi";
import { PilihBintang } from "@/components/bintang";

const KATA = ["", "Kurang", "Biasa saja", "Cukup baik", "Baik", "Sangat baik"];

// Tombol "Masukan" melayang + lembar untuk memberi nilai (1–5) dan saran. Tanpa login.
export default function MasukanPelanggan({ mejaId, usaha, naik, sembunyi }: { mejaId: string; usaha: string; naik: boolean; sembunyi: boolean }) {
  const db = useMemo(() => createClient(), []);
  const [buka, setBuka] = useState(false);
  const [nilai, setNilai] = useState(0);
  const [isi, setIsi] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [terkirim, setTerkirim] = useState(false);
  useKunciScroll(buka);
  const luar = useTutupLuar(() => setBuka(false), mengirim);

  const tutup = () => {
    setBuka(false);
    if (terkirim) {
      setTerkirim(false);
      setNilai(0);
      setIsi("");
    }
  };

  const kirim = async () => {
    if (nilai < 1 || mengirim) return;
    setMengirim(true);
    const { error } = await db.rpc("kirim_masukan", { p_meja: mejaId, p_nilai: nilai, p_isi: isi.trim() || null });
    setMengirim(false);
    if (error) return notif.gagal(error.message);
    setTerkirim(true);
  };

  return (
    <>
      {!sembunyi && !buka && (
        <div className="fixed left-4 z-[7]" style={{ bottom: `calc(env(safe-area-inset-bottom) + ${naik ? "6.25rem" : "1.5rem"})` }}>
          <button
            type="button"
            onClick={() => setBuka(true)}
            aria-label="Beri masukan"
            className="aksen-bg flex size-16 flex-col items-center justify-center gap-0.5 rounded-full shadow-xl shadow-black/25 transition active:scale-90"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />
            </svg>
            <span className="text-[11px] leading-none font-semibold">Masukan</span>
          </button>
        </div>
      )}

      {buka && (
        <div className="latar-masuk fixed inset-0 z-20 flex items-end overscroll-contain bg-slate-900/40" {...luar}>
          <div role="dialog" aria-label={`Beri masukan untuk ${usaha}`} onClick={(e) => e.stopPropagation()} className="modal-masuk mx-auto flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-[2rem] bg-white">
            <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-slate-200" />
            {terkirim ? (
              <div className="px-6 pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
                <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</div>
                <h2 className="mt-4 text-lg font-semibold">Terima kasih!</h2>
                <p className="mt-1 text-sm text-slate-500">Masukan Anda sudah diterima {usaha}.</p>
                <button onClick={tutup} className="aksen-bg mt-6 w-full rounded-full py-3.5 font-medium transition active:scale-[0.98]">
                  Selesai
                </button>
              </div>
            ) : (
              <>
                <div className="flex shrink-0 items-start justify-between gap-3 px-6 pt-4">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold">Beri masukan</h2>
                    <p className="text-xs text-slate-400">Bagaimana pengalaman Anda di {usaha}?</p>
                  </div>
                  <button onClick={tutup} aria-label="Tutup" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90">
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden>
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </div>
                <div className="mt-4 overflow-y-auto overscroll-contain px-6">
                  <PilihBintang nilai={nilai} ubah={setNilai} />
                  <p className="mt-1 h-5 text-center text-sm font-medium text-slate-500">{KATA[nilai]}</p>
                  <textarea
                    value={isi}
                    onChange={(e) => setIsi(e.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="Saran atau kesan Anda (opsional)"
                    aria-label="Masukan"
                    className="mt-3 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-(--aksen) focus:bg-white"
                  />
                </div>
                <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  <button onClick={kirim} disabled={mengirim || nilai < 1} className="aksen-bg w-full rounded-full py-3.5 font-medium transition active:scale-[0.98] disabled:opacity-50">
                    {mengirim ? "Mengirim..." : "Kirim masukan"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
