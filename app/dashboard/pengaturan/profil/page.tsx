import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import FormUsaha from "@/components/form-usaha";
import KepalaSub from "@/components/kepala-sub";

export const metadata: Metadata = { title: "Profil usaha" };

async function Isi() {
  const db = await createClient();
  const { usahaId } = await ambilAkses();
  const { data, error } = await db.from("usaha").select("nama,telepon,logo_path").eq("id", usahaId).maybeSingle();
  if (error) return <p className="mt-4 text-sm text-red-600">Gagal memuat profil: {error.message}</p>;
  const logoUrl = data?.logo_path ? db.storage.from("logo").getPublicUrl(data.logo_path).data.publicUrl : null;
  return <FormUsaha key={usahaId} u={data} logoUrl={logoUrl} />;
}

export default function Profil() {
  return (
    <div className="mx-auto max-w-2xl">
      <KepalaSub judul="Profil usaha" />
      <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Memuat profil...</p>}>
        <Isi />
      </Suspense>
    </div>
  );
}
