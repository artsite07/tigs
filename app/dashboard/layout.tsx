import { Suspense } from "react";
import type { Metadata } from "next";
import { ambilIdentitasUsaha, metaUsaha } from "@/lib/meta-usaha";
import Tema from "@/components/tema";
import { TawaranPasang } from "@/components/pwa";
import Merek from "@/components/merek";
import { createClient } from "@/lib/supabase/server";
import DashNav from "@/components/dash-nav";
import PantauMasuk from "@/components/pantau-masuk";
import Pengguna from "@/components/pengguna";
import UsahaAktif from "@/components/usaha-aktif";
import { ambilAkses } from "@/lib/akses-server";
import { menuTampil, type KunciMenu } from "@/lib/akses";
import Terkunci from "@/components/terkunci";
import { ambilRiwayatTransfer, ambilStatusSetoran } from "@/lib/tagihan";

// Navigasi hanya tampil bila ada lebih dari 1 menu yang boleh diakses.
function Cangkang({ tampil, nama, logo, children }: { tampil: KunciMenu[]; nama?: string; logo?: string | null; children?: React.ReactNode }) {
  const nav = tampil.length > 1;
  return (
    <div className="flex flex-1 bg-white text-slate-900">
      {nav && (
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-100 bg-white p-4 lg:flex">
          <div className="mb-6 px-2 pt-1"><Merek nama={nama} logo={logo} /></div>
          <Suspense>
            <UsahaAktif id="usaha-samping" posisi="left-4 top-28" className="-mt-2 mb-4" />
          </Suspense>
          <DashNav tampil={tampil} />
          <div className="mt-auto">
            <Suspense>
              <Pengguna />
            </Suspense>
          </div>
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`flex items-center justify-between gap-3 bg-white px-4 py-3 ${nav ? "lg:hidden" : "lg:px-8"}`}>
          <Merek nama={nama} logo={logo} />
          <div className="flex min-w-0 flex-1 justify-center">
            <Suspense>
              <UsahaAktif id="usaha-atas" posisi="left-4 top-14" />
            </Suspense>
          </div>
          <div className="shrink-0">
            <Suspense>
              <Pengguna ringkas />
            </Suspense>
          </div>
        </header>
        <main className={`flex-1 px-4 py-6 lg:px-8 lg:py-8 ${nav ? "pb-28 lg:pb-8" : ""}`}>{children}</main>
      </div>
      {nav && <DashNav bawah tampil={tampil} />}
    </div>
  );
}

// Judul tab = nama usaha aktif (halaman anak: "Judul · Nama usaha"), favicon = logo usaha.
export async function generateMetadata(): Promise<Metadata> {
  const { nama, logo } = await ambilIdentitasUsaha();
  return { ...metaUsaha(nama, logo), ...(nama ? { title: { default: nama, template: `%s · ${nama}` } } : {}) };
}

async function Kerangka({ children }: { children: React.ReactNode }) {
  const akses = await ambilAkses();
  const tampil = menuTampil(akses);
  const db = await createClient();
  const { data } = await db.from("usaha").select("nama,logo_path").eq("id", akses.usahaId).maybeSingle();
  const logo = data?.logo_path ? db.storage.from("logo").getPublicUrl(data.logo_path).data.publicUrl : null;
  // Satu usaha terkunci (setoran lewat toleransi) = layar kunci; usaha lain di akun yang sama tetap normal.
  const status = await ambilStatusSetoran(db, akses.usahaId).catch(() => null);
  if (status?.terkunci) {
    const riwayat = await ambilRiwayatTransfer(db, akses.usahaId).catch(() => []);
    return (
      <Tema logo={logo}>
        <div className="flex flex-1 bg-white text-slate-900">
          <Terkunci nama={data?.nama} logo={logo} s={status} riwayat={riwayat} usahaId={akses.usahaId} pemilik={!akses.karyawan} />
        </div>
      </Tema>
    );
  }
  return (
    <Tema logo={logo}>
      <PantauMasuk usahaId={akses.usahaId} pesanan={tampil.includes("pesanan")} masukan={tampil.includes("masukan")}>
        <Cangkang tampil={tampil} nama={data?.nama} logo={logo}>{children}</Cangkang>
      </PantauMasuk>
      <TawaranPasang />
    </Tema>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<Cangkang tampil={[]} />}>
      <Kerangka>{children}</Kerangka>
    </Suspense>
  );
}
