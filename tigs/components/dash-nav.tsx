"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { KunciMenu } from "@/lib/akses";

const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// siap: false = halaman belum dibuat (tampil nonaktif). Ubah ke true saat halaman jadi.
const MENU: { kunci: KunciMenu; href: string; nama: string; siap: boolean; ikon: React.ReactNode }[] = [
  {
    kunci: "pesanan",
    href: "/dashboard",
    nama: "Pesanan",
    siap: true,
    ikon: (
      <>
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="M9 12h6M9 16h4" />
      </>
    ),
  },
  {
    kunci: "produk",
    href: "/dashboard/produk",
    nama: "Produk",
    siap: true,
    ikon: (
      <>
        <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
        <path d="M3.3 7.5 12 12.5l8.7-5M12 22V12.5" />
      </>
    ),
  },
  {
    kunci: "laporan",
    href: "/dashboard/laporan",
    nama: "Laporan",
    siap: true,
    ikon: <path d="M6 20v-8M12 20V4M18 20v-5" />,
  },
  {
    kunci: "kasir",
    href: "/kasir",
    nama: "Kasir",
    siap: true,
    ikon: (
      <>
        <rect x="4" y="3" width="16" height="7" rx="1.5" />
        <path d="M6 10l-2 10h16l-2-10M9 14h6" />
      </>
    ),
  },
  {
    kunci: "pengaturan",
    href: "/dashboard/pengaturan",
    nama: "Pengaturan",
    siap: true,
    ikon: (
      <>
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </>
    ),
  },
];

export default function DashNav({ bawah = false, tampil }: { bawah?: boolean; tampil: KunciMenu[] }) {
  const path = usePathname();
  const menu = MENU.filter((m) => tampil.includes(m.kunci));

  return (
    <nav
      className={
        bawah
          ? "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-20 mx-auto grid max-w-xl rounded-full bg-white p-1.5 shadow-xl ring-1 shadow-black/15 ring-slate-100 lg:hidden"
          : "flex flex-col gap-1"
      }
      style={bawah ? { gridTemplateColumns: `repeat(${menu.length}, minmax(0, 1fr))` } : undefined}
    >
      {menu.map((m) => {
        const aktif = m.href === "/dashboard" ? path === m.href : path.startsWith(m.href);
        const isi = (
          <>
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" {...p}>
              {m.ikon}
            </svg>
            <span>{m.nama}</span>
            {!bawah && !m.siap && (
              <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                Segera
              </span>
            )}
          </>
        );
        const dasar = bawah
          ? "flex flex-col min-w-0 items-center gap-0.5 rounded-full py-2 text-[10px] font-semibold transition active:scale-95"
          : "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-95";

        if (!m.siap)
          return (
            <span key={m.href} aria-disabled className={`${dasar} cursor-not-allowed text-slate-300`}>
              {isi}
            </span>
          );
        return (
          <Link
            key={m.href}
            href={m.href}
            aria-current={aktif ? "page" : undefined}
            className={`${dasar} ${
              aktif
                ? "aksen-bg shadow-md shadow-black/15"
                : "text-slate-500 hover:text-slate-900 " + (bawah ? "" : "hover:bg-slate-100")
            }`}
          >
            {isi}
          </Link>
        );
      })}
    </nav>
  );
}
