import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ambilIdentitasUsaha, metaUsaha } from "@/lib/meta-usaha";
import { ambilAkses } from "@/lib/akses-server";
import { rumahKaryawan } from "@/lib/akses";
import { keluar } from "@/app/dashboard/actions";
import Pemesanan, { type DataMenu } from "@/components/pemesanan";
import { TawaranPasang } from "@/components/pwa";

export async function generateMetadata(): Promise<Metadata> {
  const { nama, logo } = await ambilIdentitasUsaha();
  return { ...metaUsaha(nama, logo), title: nama ? `Kasir · ${nama}` : "Kasir · Tigs" };
}

// Tempat khusus bernama "Kasir": pesanan dari sini masuk ke papan Pesanan seperti pesanan QR.
// Dibuat otomatis sekali; tidak muncul di daftar QR tempat.
const galat = (t: string) => <p className="p-6 text-center text-sm text-red-600">{t}</p>;

async function Isi() {
  const akses = await ambilAkses();
  if (!akses.userId) redirect("/");
  if (akses.karyawan && !akses.izin.includes("kasir")) redirect(rumahKaryawan(akses.izin));

  const db = await createClient();
  const { data: id, error: eMeja } = await db.rpc("siapkan_meja_kasir", { p_usaha: akses.usahaId });
  if (eMeja) return galat(`Gagal menyiapkan tempat Kasir: ${eMeja.message}`);
  const mejaId = id as string | null;
  if (!mejaId) return galat("Gagal menyiapkan tempat Kasir.");

  const { data, error } = await db.rpc("menu_meja", { p_meja: mejaId });
  if (error) return galat(`Gagal memuat menu: ${error.message}`);
  if (!data) return galat("Menu kasir tidak ditemukan.");

  const menu = data as DataMenu;
  const logo = menu.usaha?.logo_path ? db.storage.from("logo").getPublicUrl(menu.usaha.logo_path).data.publicUrl : null;

  // pemilik kembali ke Pengaturan; karyawan ke dashboard bila punya menu lain, selalu bisa keluar
  const kembali = !akses.karyawan
    ? { href: "/dashboard/pengaturan", label: "Pengaturan" }
    : akses.izin.some((i) => i !== "kasir")
      ? { href: "/dashboard", label: "Dashboard" }
      : undefined;
  const aksiKanan = akses.karyawan ? (
    <form action={keluar}>
      <button className="rounded-full bg-slate-100 px-4 py-1.5 text-sm font-medium text-red-600 transition active:scale-95">Keluar</button>
    </form>
  ) : undefined;

  return (
    <>
      <Pemesanan mejaId={mejaId} menu={menu} logo={logo} kembali={kembali} aksiKanan={aksiKanan} />
      <TawaranPasang />
    </>
  );
}

export default function HalamanKasir() {
  return (
    <Suspense fallback={<p className="p-6 text-center text-sm text-slate-500">Memuat kasir...</p>}>
      <Isi />
    </Suspense>
  );
}
