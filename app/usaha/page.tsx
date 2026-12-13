import { Suspense } from "react";
import TombolKenali from "@/components/tombol-kenali";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Merek from "@/components/merek";
import Pengguna from "@/components/pengguna";
import DaftarUsaha, { type UsahaKartu } from "@/components/daftar-usaha";
import { ambilAkses } from "@/lib/akses-server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Daftar usaha" };

async function Isi() {
  const a = await ambilAkses();
  if (!a.userId) redirect("/");
  const db = await createClient();
  // Daftar usaha dari ambilAkses (sumber yang sama dengan dashboard); logo diambil terpisah dan boleh gagal.
  const [{ data: logoBaris }, { data: profil }, { data: auth }] = await Promise.all([
    db.from("usaha").select("id,logo_path").in("id", a.usaha.map((u) => u.id)),
    db.from("profiles").select("nama").maybeSingle(),
    db.auth.getUser(),
  ]);
  const logoPath = new Map((logoBaris ?? []).map((l) => [l.id as string, l.logo_path as string | null]));
  const kartu = (u: { id: string; nama: string }): UsahaKartu => {
    const path = logoPath.get(u.id);
    return { id: u.id, nama: u.nama, logo: path ? db.storage.from("logo").getPublicUrl(path).data.publicUrl : null };
  };
  const milik = a.milik.map(kartu);
  const ikut = a.ikut.map((u) => ({ ...kartu(u), izin: u.izin }));
  const panggilan = (profil?.nama || auth.user?.email?.split("@")[0] || "").trim();

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Pilih usaha</h1>
      <p className="mt-1.5 text-sm text-slate-500 lg:text-base">
        {panggilan ? `Halo, ${panggilan}. ` : ""}Pilih usaha yang ingin dibuka.
      </p>
      <DaftarUsaha usaha={milik} ikut={ikut} aktifId={a.usahaId} />
    </>
  );
}

export default function Usaha() {
  return (
    <div className="tema-tigs flex flex-1 flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-100 bg-white/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <Merek nama="Tigs" />
          <div className="flex shrink-0 items-center gap-3">
            <TombolKenali ringkas />
            <Suspense fallback={<div className="size-9 rounded-full bg-slate-100" />}>
              <Pengguna ringkas dariDaftarUsaha />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 lg:px-8 lg:py-12">
        <Suspense fallback={<p className="text-sm text-slate-500">Memuat usaha...</p>}>
          <Isi />
        </Suspense>
      </main>
    </div>
  );
}
