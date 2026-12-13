"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/admin", nama: "Ringkasan" },
  { href: "/admin/usaha", nama: "Usaha" },
  { href: "/admin/setoran", nama: "Setoran" },
  { href: "/admin/pengguna", nama: "Pengguna" },
];

// Tab di atas (mobile) dan daftar vertikal (desktop, prop `tegak`)
export default function AdminNav({ tegak = false }: { tegak?: boolean }) {
  const path = usePathname();
  const aktif = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav aria-label="Super admin" className={tegak ? "flex flex-col gap-1" : "flex gap-2 overflow-x-auto"}>
      {MENU.map((m) => (
        <Link
          key={m.href}
          href={m.href}
          aria-current={aktif(m.href) ? "page" : undefined}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
            aktif(m.href) ? "aksen-bg" : "text-slate-600 hover:bg-slate-100"
          } ${tegak ? "" : "border border-slate-200"}`}
        >
          {m.nama}
        </Link>
      ))}
    </nav>
  );
}
