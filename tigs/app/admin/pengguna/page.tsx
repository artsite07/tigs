import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { ambilPengguna } from "@/lib/admin-data";
import { wajibSuperAdmin } from "@/lib/super-admin";
import { Galat, kotak, tglWaktu } from "@/components/admin-ui";

export const metadata: Metadata = { title: "Pengguna" };

const WARNA: Record<string, string> = {
  "super admin": "bg-slate-900 text-white",
  pemilik: "bg-lembut text-(--aksen)",
  karyawan: "bg-slate-100 text-slate-600",
  "tanpa usaha": "bg-amber-100 text-amber-800",
};

async function Isi({ cari }: { cari: PageProps<"/admin/pengguna">["searchParams"] }) {
  await wajibSuperAdmin();
  const sp = await cari;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().toLowerCase() ?? "";
  await io(); // data pengguna berubah tiap saat
  let semua;
  try {
    semua = await ambilPengguna();
  } catch (e) {
    return <Galat pesan={e instanceof Error ? e.message : "Terjadi kesalahan."} />;
  }
  const tampil = semua.filter((p) => !q || p.email.toLowerCase().includes(q) || p.nama.toLowerCase().includes(q));
  return (
    <>
      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Cari nama atau email" className="isian w-72 max-w-full" />
        <button className="rounded-full aksen-bg px-4 py-2 text-sm font-medium">Cari</button>
      </form>
      <p className="mt-3 text-sm text-slate-500">{tampil.length} dari {semua.length} pengguna</p>
      <ul className="mt-2 space-y-3">
        {tampil.map((p) => (
          <li key={p.id} className={`${kotak} flex items-center gap-3`}>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{p.nama || p.email}</span>
              <span className="block truncate text-xs text-slate-500">{p.nama ? `${p.email} · ` : ""}{p.usaha.join(", ") || "tanpa usaha"}</span>
              <span className="block text-xs text-slate-400">Daftar {tglWaktu(p.dibuat)} · masuk terakhir {tglWaktu(p.masukTerakhir)}</span>
            </span>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${WARNA[p.peran]}`}>{p.peran}</span>
          </li>
        ))}
        {tampil.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Tidak ada pengguna yang cocok.</li>}
      </ul>
    </>
  );
}

export default function Pengguna({ searchParams }: PageProps<"/admin/pengguna">) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">Pengguna</h1>
      <p className="mt-1 text-sm text-slate-500">Semua akun: pemilik, karyawan, dan super admin.</p>
      <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat pengguna...</p>}>
        <Isi cari={searchParams} />
      </Suspense>
    </div>
  );
}
