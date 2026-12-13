"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

type Jenis = "sukses" | "gagal" | "info";
type Item = { id: number; jenis: Jenis; teks: string; keluar: boolean };

// Penyimpanan kecil di luar React: notif.sukses("...") bisa dipanggil dari komponen client mana pun,
// tanpa provider. Hanya satu pil tampil sekaligus; yang baru menggantikan yang lama.
let item: Item | null = null;
let nomor = 0;
let tahan: ReturnType<typeof setTimeout> | undefined;
let hilang: ReturnType<typeof setTimeout> | undefined;
const pendengar = new Set<() => void>();

const KELUAR_MS = 260;

function pasang(baru: Item | null) {
  item = baru;
  pendengar.forEach((f) => f());
}

function tampil(jenis: Jenis, teks: string, ms: number) {
  clearTimeout(tahan);
  clearTimeout(hilang);
  pasang({ id: ++nomor, jenis, teks, keluar: false });
  tahan = setTimeout(() => {
    if (item) pasang({ ...item, keluar: true });
    hilang = setTimeout(() => pasang(null), KELUAR_MS);
  }, ms);
}

export const notif = {
  sukses: (teks: string) => tampil("sukses", teks, 2400),
  gagal: (teks: string) => tampil("gagal", teks, 4200),
  info: (teks: string) => tampil("info", teks, 2800),
};

// Untuk hasil server action berbentuk { ok?, error? }
export function PesanHasil({ h }: { h: { ok?: string; error?: string } }) {
  useEffect(() => {
    if (h.error) notif.gagal(h.error);
    else if (h.ok) notif.sukses(h.ok);
  }, [h]);
  return null;
}

const langganan = (f: () => void) => {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
};

const IKON: Record<Jenis, { warna: string; path: string }> = {
  sukses: { warna: "bg-emerald-500", path: "M5 12.5l4.5 4.5L19 7.5" },
  gagal: { warna: "bg-red-500", path: "M7 7l10 10M17 7L7 17" },
  info: { warna: "bg-blue-500", path: "M12 11v6M12 7.5v.01" },
};

export default function Notifikasi() {
  const n = useSyncExternalStore(
    langganan,
    () => item,
    () => null,
  );

  // Popover masuk "top layer", sehingga pil tetap terlihat di atas modal <dialog>.
  const wadah = useRef<HTMLDivElement>(null);
  const nomorPil = n?.id;
  useEffect(() => {
    const w = wadah.current;
    if (!w?.showPopover || nomorPil === undefined) return;
    if (w.matches(":popover-open")) w.hidePopover();
    w.showPopover();
  }, [nomorPil]);

  return (
    <div ref={wadah} popover="manual" className="pil-wadah" aria-live="polite" aria-atomic="true">
      {n && (
        <div
          key={n.id}
          role={n.jenis === "gagal" ? "alert" : "status"}
          className={`${n.keluar ? "pil-keluar" : "pil-masuk"} flex max-w-[min(24rem,calc(100vw-2rem))] items-center gap-2 bg-slate-900 py-1.5 pr-4 pl-1.5 text-[13px] font-medium text-white shadow-lg shadow-slate-900/25 ${
            n.teks.length > 44 ? "rounded-2xl" : "rounded-full"
          }`}
        >
          <span className={`pil-ikon flex size-5 shrink-0 items-center justify-center rounded-full ${IKON[n.jenis].warna}`}>
            <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={IKON[n.jenis].path} />
            </svg>
          </span>
          <span className="min-w-0 py-0.5 leading-snug">{n.teks}</span>
        </div>
      )}
    </div>
  );
}
