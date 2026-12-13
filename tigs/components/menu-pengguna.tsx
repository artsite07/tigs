"use client";

import Link from "next/link";
import { keluar } from "@/app/dashboard/actions";

const item = "block w-full rounded-full px-3 py-2 text-left text-sm font-medium hover:bg-slate-100";

export default function MenuPengguna({ nama, email, ringkas = false, superAdmin = false }: { nama: string; email: string; ringkas?: boolean; superAdmin?: boolean }) {
  const id = ringkas ? "menu-pengguna-hp" : "menu-pengguna";
  return (
    <>
      <button popoverTarget={id} aria-label="Menu pengguna" className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left hover:bg-slate-100">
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
        id={id}
        popover="auto"
        className={`fixed inset-auto m-0 w-52 rounded-3xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-lg ${
          ringkas ? "right-4 top-16" : "bottom-20 left-4"
        }`}
      >
        {ringkas && <p className="truncate px-3 py-1 text-xs text-slate-500">{email}</p>}
        <Link href="/dashboard/akun" onClick={() => document.getElementById(id)?.hidePopover()} className={item}>
          Akun saya
        </Link>
        {superAdmin && (
          <Link href="/admin" className={item}>
            Super admin
          </Link>
        )}
        <form action={keluar}>
          <button className={`${item} text-red-600`}>Keluar</button>
        </form>
      </div>
    </>
  );
}
