import Link from "next/link";
import type { Metadata } from "next";
import { keluar } from "@/app/dashboard/actions";
import { TombolPasang } from "@/components/pwa";

export const metadata: Metadata = { title: "Pengaturan" };

const MENU = [
  { href: "/dashboard/pengaturan/profil", nama: "Profil", ket: "Data usaha atau toko" },
  { href: "/dashboard/pengaturan/usaha", nama: "Usaha & cabang", ket: "Tambah cabang dan ganti usaha yang dipakai" },
  { href: "/kasir", nama: "Kasir", ket: "Buat pesanan langsung dari kasir" },
  { href: "/dashboard/pengaturan/karyawan", nama: "Karyawan", ket: "Akun karyawan dan menu yang boleh diakses" },
  { href: "/dashboard/pengaturan/qr", nama: "QR tempat", ket: "Daftar tempat" },
  { href: "/dashboard/pengaturan/setoran", nama: "Setoran", ket: "Biaya admin dan setoran" },
];

const baris = "kartu block w-full px-5 py-4 text-left transition active:scale-[0.98]";

export default function Pengaturan() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
      <nav className="mt-6 space-y-3">
        {MENU.map((m) => (
          <Link key={m.href} href={m.href} className={baris}>
            <span className="block font-medium">{m.nama}</span>
            <span className="block text-sm text-slate-500">{m.ket}</span>
          </Link>
        ))}
        <TombolPasang className={baris} />
        <form action={keluar}>
          <button className={`${baris} font-medium text-red-600`}>Logout</button>
        </form>
      </nav>
    </div>
  );
}
