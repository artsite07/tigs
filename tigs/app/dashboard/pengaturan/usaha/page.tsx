import { Suspense } from "react";
import type { Metadata } from "next";
import { ambilAkses } from "@/lib/akses-server";
import KelolaUsaha from "@/components/kelola-usaha";
import KepalaSub from "@/components/kepala-sub";

export const metadata: Metadata = { title: "Usaha & cabang" };

async function Isi() {
  const a = await ambilAkses();
  return <KelolaUsaha usaha={a.usaha} aktifId={a.usahaId} />;
}

export default function Usaha() {
  return (
    <div className="mx-auto max-w-2xl">
      <KepalaSub judul="Usaha & cabang" />
      <p className="mt-1 text-sm text-slate-500">Untuk pemilik yang punya lebih dari satu usaha atau cabang. Ganti usaha lewat tombol di atas menu, atau di sini.</p>
      <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Memuat usaha...</p>}>
        <Isi />
      </Suspense>
    </div>
  );
}
