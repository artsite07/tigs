"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { keluar } from "@/app/dashboard/actions";
import ModalAkun from "./modal-akun";

const item = "block w-full rounded-full px-3 py-2 text-left text-sm font-medium hover:bg-slate-100";

export default function MenuPengguna({ nama, namaProfil = "", email, ringkas = false, superAdmin = false, daftarUsaha = false }: { nama: string; namaProfil?: string; email: string; ringkas?: boolean; superAdmin?: boolean; daftarUsaha?: boolean }) {
  const id = ringkas ? "menu-pengguna-hp" : "menu-pengguna";
  const tombol = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [akun, setAkun] = useState(false);
  // Menu ringkas ditaruh tepat di bawah tombolnya (bukan di tepi layar), jadi tetap pas
  // walau header dibatasi lebar maksimum. Dipasang sebelum popover terbuka.
  const taruh = () => {
    if (!ringkas || !tombol.current || !menu.current) return;
    const r = tombol.current.getBoundingClientRect();
    const s = menu.current.style;
    s.top = `${r.bottom + 8}px`;
    s.right = `${Math.max(8, document.documentElement.clientWidth - r.right)}px`;
    s.left = "auto";
    s.bottom = "auto";
  };
  return (
    <>
      <button ref={tombol} onClick={taruh} popoverTarget={id} aria-label="Menu pengguna" className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left hover:bg-slate-100">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lembut text-sm font-semibold text-(--aksen)">
          {nama.charAt(0).toUpperCase()}
        </span>
        {!ringkas && (
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{nama}</span>
            <span className="block truncate text-xs text-slate-500">{email}</span>
          </span>
        )}
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        className={`fixed inset-auto m-0 w-52 rounded-3xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-lg ${
          ringkas ? "right-4 top-16" : "bottom-20 left-4"
        }`}
      >
        {ringkas && <p className="truncate px-3 py-1 text-xs text-slate-500">{email}</p>}
        <button
          type="button"
          onClick={() => {
            menu.current?.hidePopover();
            setAkun(true);
          }}
          className={item}
        >
          Akun saya
        </button>
        {daftarUsaha && (
          <Link href="/usaha" className={item}>
            Daftar usaha
          </Link>
        )}
        {superAdmin && (
          <Link href="/admin" className={item}>
            Super admin
          </Link>
        )}
        <form action={keluar}>
          <button className={`${item} text-red-600`}>Keluar</button>
        </form>
      </div>
      {akun && <ModalAkun nama={namaProfil} email={email} onTutup={() => setAkun(false)} />}
    </>
  );
}
