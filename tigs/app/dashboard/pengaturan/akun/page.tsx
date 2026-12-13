import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { FormNama, FormSandi } from "@/components/pengaturan";
import KepalaSub from "@/components/kepala-sub";

export const metadata: Metadata = { title: "Akun" };

async function Nama() {
  const db = await createClient();
  const { data, error } = await db.from("profiles").select("nama").maybeSingle();
  if (error) return <p className="mt-4 text-sm text-red-600">Gagal memuat akun: {error.message}</p>;
  return <FormNama nama={data?.nama ?? ""} />;
}

export default function Akun() {
  return (
    <div className="mx-auto max-w-2xl">
      <KepalaSub judul="Akun" />
      <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Memuat akun...</p>}>
        <Nama />
      </Suspense>
      <FormSandi />
    </div>
  );
}
