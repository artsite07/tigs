"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useKunciScroll, useTutupLuar } from "@/lib/modal";

type Ajakan = Event & { prompt: () => Promise<unknown> };

// Peristiwa pasang bisa muncul sebelum tombolnya tampil, jadi ditangkap di tingkat modul.
// preventDefault juga mencegah ajakan otomatis Chrome di halaman pelanggan.
let ajakan: Ajakan | null = null;
const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    ajakan = e as Ajakan;
    kabari();
  });
  window.addEventListener("appinstalled", () => {
    ajakan = null;
    kabari();
  });
}

const langganan = (f: () => void) => {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
};

// Dipasang sekali di layout root. Hanya di produksi agar cache tidak mengganggu `next dev`.
export function DaftarSw() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}

// iPadOS mengaku sebagai Mac, jadi dibedakan lewat layar sentuh.
const perangkatIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const terpasang = () => window.matchMedia("(display-mode: standalone)").matches;
const PETUNJUK_IOS = "Ketuk tombol Bagikan di peramban, lalu pilih “Tambah ke Layar Utama”.";

function usePasang() {
  const bisa = useSyncExternalStore(langganan, () => ajakan !== null, () => false);
  const ios = useSyncExternalStore(langganan, () => perangkatIos() && !terpasang(), () => false);

  async function pasang() {
    const a = ajakan;
    if (!a) return;
    ajakan = null; // satu ajakan hanya bisa dipakai sekali
    await a.prompt();
    kabari();
  }

  return { bisa, ios, pasang };
}

// Tombol "Pasang aplikasi" (di Pengaturan). Tidak tampil jika sudah terpasang atau peramban tidak mendukung.
export function TombolPasang({ className }: { className?: string }) {
  const { bisa, ios, pasang } = usePasang();
  const [petunjuk, setPetunjuk] = useState(false);

  if (!bisa && !ios) return null;

  return (
    <button type="button" onClick={() => (bisa ? pasang() : setPetunjuk((x) => !x))} className={className}>
      <span className="block font-medium">Pasang aplikasi</span>
      <span className="block text-sm font-normal text-slate-500">{petunjuk ? PETUNJUK_IOS : "Buka Tigs langsung dari layar utama"}</span>
    </button>
  );
}

const KUNCI_TAWARAN = "pasang:terakhir";
const JEDA = 3 * 24 * 60 * 60 * 1000;

const sudahWaktunya = () => {
  try {
    return Date.now() - Number(localStorage.getItem(KUNCI_TAWARAN) ?? 0) >= JEDA;
  } catch {
    return false; // tanpa penyimpanan, jedanya tak bisa diingat: jangan ganggu
  }
};

// Tawaran pasang untuk TOKO (dashboard & kasir, jangan dipasang di halaman pelanggan).
// Muncul paling sering sekali tiap 3 hari per perangkat.
export function TawaranPasang() {
  const { bisa, ios, pasang } = usePasang();
  const [buka, setBuka] = useState(false);
  const tersedia = bisa || ios;

  useEffect(() => {
    if (!tersedia) return;
    let tunda: ReturnType<typeof setTimeout>;
    const jadwalkan = () => {
      clearTimeout(tunda);
      tunda = setTimeout(() => {
        // jangan menimpa modal lain; dicoba lagi pada kesempatan berikutnya
        if (document.visibilityState !== "visible" || document.querySelector("dialog[open]") || !sudahWaktunya()) return;
        try {
          localStorage.setItem(KUNCI_TAWARAN, String(Date.now()));
        } catch {
          return;
        }
        setBuka(true);
      }, 2000);
    };
    jadwalkan();
    // tab toko sering dibiarkan terbuka berhari-hari
    document.addEventListener("visibilitychange", jadwalkan);
    return () => {
      clearTimeout(tunda);
      document.removeEventListener("visibilitychange", jadwalkan);
    };
  }, [tersedia]);

  if (!buka) return null;
  return (
    <ModalPasang
      ios={!bisa}
      onPasang={() => {
        setBuka(false);
        pasang();
      }}
      onTutup={() => setBuka(false)}
    />
  );
}

function ModalPasang({ ios, onPasang, onTutup }: { ios: boolean; onPasang: () => void; onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  useKunciScroll();
  const luar = useTutupLuar(onTutup);

  return (
    <dialog ref={dlg} aria-labelledby="judul-pasang" onCancel={(e) => e.preventDefault()} {...luar} className="modal-masuk lembar max-w-md">
      <div className="px-6 pt-5 pb-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ikon/icon-192.png" alt="" className="mx-auto size-20 rounded-2xl ring-1 ring-slate-200" />
        <h2 id="judul-pasang" className="mt-4 text-lg font-semibold tracking-tight">Pasang aplikasi Tigs</h2>
        <p className="mt-1.5 text-sm text-slate-500">Buka pesanan toko langsung dari layar utama, tanpa mencari tab peramban.</p>
        {ios && <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{PETUNJUK_IOS}</p>}
        <div className="mt-5 space-y-2">
          <button type="button" onClick={ios ? onTutup : onPasang} className="aksen-bg w-full rounded-full px-4 py-3 text-sm font-semibold">
            {ios ? "Mengerti" : "Pasang"}
          </button>
          {!ios && (
            <button type="button" onClick={onTutup} className="w-full rounded-full px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
              Nanti saja
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
