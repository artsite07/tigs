import type { Metadata } from "next";

export const metadata: Metadata = { title: "Belum ada akses" };

// Tujuan karyawan yang belum diberi izin menu apa pun. Akun dibuka lewat menu profil (modal).
export default function BelumAdaAkses() {
  return (
    <div className="kartu mx-auto max-w-md px-6 py-16 text-center">
      <p className="font-medium text-slate-700">Belum ada menu untuk Anda</p>
      <p className="mt-1 text-sm text-slate-500">Minta pemilik usaha memberi akses menu. Nama dan kata sandi bisa diubah lewat menu profil di atas.</p>
    </div>
  );
}
