import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { bersihkanIzin } from "@/lib/akses";
import { DaftarKaryawan, TambahKaryawan } from "@/components/karyawan";
import KepalaSub from "@/components/kepala-sub";

export const metadata: Metadata = { title: "Karyawan" };

async function Daftar() {
  const db = await createClient();
  const { usahaId, usaha } = await ambilAkses();
  const { data, error } = await db.from("karyawan").select("id,email,nama,izin,user_id").eq("usaha_id", usahaId).order("created_at");
  if (error) return <p className="mt-4 text-sm text-red-600">Gagal memuat karyawan: {error.message}. Pastikan migrasi karyawan dan cabang sudah dijalankan.</p>;
  return (
    <>
      <p className="mt-4 text-xs text-slate-500">Karyawan usaha: {usaha.find((u) => u.id === usahaId)?.nama ?? "-"}</p>
      <DaftarKaryawan key={usahaId} data={data.map(({ user_id, ...k }) => ({ ...k, izin: bersihkanIzin(k.izin), tersambung: !!user_id }))} />
    </>
  );
}

export default function Karyawan() {
  return (
    <div className="mx-auto max-w-2xl">
      <KepalaSub judul="Karyawan" />
      <p className="mt-1 text-sm text-slate-500">
        Karyawan terikat ke usaha yang sedang aktif dan masuk dengan email dan kata sandi di halaman login. Menu yang tidak diberi akses disembunyikan dan ditolak. Jika hanya diberi satu menu, navigasi tidak ditampilkan.
      </p>
      <TambahKaryawan />
      <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Memuat karyawan...</p>}>
        <Daftar />
      </Suspense>
    </div>
  );
}
