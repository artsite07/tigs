"use client";

import Link from "next/link";
import { useTransition } from "react";
import { pilihUsaha } from "@/app/dashboard/actions";
import { notif } from "@/components/notifikasi";
import type { UsahaRingkas } from "@/lib/akses";

// Pilih usaha (cabang) yang sedang dipakai. Popover seperti menu pengguna.
export default function PilihUsaha({
  id,
  usaha,
  aktifId,
  posisi,
  className = "",
  kerja = [],
  kelola,
}: {
  id: string;
  usaha: UsahaRingkas[];
  aktifId: string;
  posisi: string;
  className?: string;
  kerja?: string[]; // id usaha tempat jadi karyawan
  kelola: boolean;
}) {
  const [sibuk, mulai] = useTransition();
  const aktif = usaha.find((u) => u.id === aktifId);

  const pilih = (uid: string) => {
    document.getElementById(id)?.hidePopover();
    if (uid === aktifId) return;
    mulai(async () => {
      const h = await pilihUsaha(uid);
      if (h?.error) notif.gagal(h.error);
    });
  };

  return (
    <div className={`min-w-0 ${className}`}>
      <button
        popoverTarget={id}
        aria-label="Ganti usaha"
        disabled={sibuk}
        className="flex w-full max-w-56 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
      >
        <span className="min-w-0 flex-1 truncate">{aktif?.nama ?? "Usaha"}</span>
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 10l5 5 5-5" />
        </svg>
      </button>
      <div id={id} popover="auto" className={`fixed inset-auto m-0 w-60 rounded-3xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-lg ${posisi}`}>
        <ul className="max-h-64 overflow-y-auto">
          {usaha.map((u) => (
            <li key={u.id}>
              <button
                onClick={() => pilih(u.id)}
                className={`flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-sm font-medium hover:bg-slate-100 ${u.id === aktifId ? "text-(--aksen)" : ""}`}
              >
                <span className="min-w-0 flex-1 truncate">{u.nama}</span>
                {kerja.includes(u.id) && <span className="shrink-0 text-[11px] font-normal text-slate-400">Karyawan</span>}
                {u.id === aktifId && <span aria-hidden>✓</span>}
              </button>
            </li>
          ))}
        </ul>
        <Link
          href={kelola ? "/dashboard/pengaturan/usaha" : "/usaha"}
          onClick={() => document.getElementById(id)?.hidePopover()}
          className="mt-1 block rounded-full border-t border-slate-100 px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
        >
          {kelola ? "Kelola usaha" : "Daftar usaha"}
        </Link>
      </div>
    </div>
  );
}
