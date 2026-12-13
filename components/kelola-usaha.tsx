"use client";

import { useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import type { UsahaRingkas } from "@/lib/akses";
import { pilihUsaha } from "@/app/dashboard/actions";
import { hapusUsaha, tambahUsaha } from "@/app/dashboard/pengaturan/usaha/actions";

const kotak = "mt-4 kartu p-4";
const input = "w-full isian ";
const aksi = "rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

export default function KelolaUsaha({ usaha, aktifId }: { usaha: UsahaRingkas[]; aktifId: string }) {
  const [nama, setNama] = useState("");
  const [sibuk, mulai] = useTransition();

  const tambah = (e: React.FormEvent) => {
    e.preventDefault();
    mulai(async () => {
      const h = await tambahUsaha(nama);
      if (h.error) return notif.gagal(h.error);
      notif.sukses(h.ok ?? "Usaha ditambahkan");
      setNama("");
    });
  };

  const pakai = (id: string) =>
    mulai(async () => {
      const h = await pilihUsaha(id);
      if (h?.error) notif.gagal(h.error);
      else notif.sukses("Usaha diganti");
    });

  const hapus = (u: UsahaRingkas) => {
    if (!confirm(`Hapus usaha "${u.nama}"? Semua tempat, produk, dan riwayat pesanannya ikut terhapus dan tidak bisa dikembalikan.`)) return;
    mulai(async () => {
      const h = await hapusUsaha(u.id);
      if (h.error) notif.gagal(h.error);
      else notif.sukses(h.ok ?? "Usaha dihapus");
    });
  };

  return (
    <>
      <form onSubmit={tambah} className={kotak}>
        <h2 className="judul-bagian">Tambah usaha atau cabang</h2>
        <div className="mt-3 flex gap-2">
          <input value={nama} onChange={(e) => setNama(e.target.value)} required maxLength={80} placeholder="Contoh: Cabang Pasar Baru" aria-label="Nama usaha" className={input} />
          <button disabled={sibuk} className="shrink-0 rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            Tambah
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Tiap usaha punya tempat, produk, pesanan, laporan, setoran, dan karyawan sendiri. Logo dan telepon diatur di Profil setelah usahanya dipakai.</p>
      </form>

      <section className={kotak}>
        <h2 className="judul-bagian">Usaha saya ({usaha.length})</h2>
        <ul className="mt-2 divide-y divide-slate-100">
          {usaha.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{u.nama}</span>
              {u.id === aktifId ? (
                <span className="rounded-full bg-lembut px-3 py-1 text-xs font-medium text-(--aksen)">Dipakai</span>
              ) : (
                <button type="button" disabled={sibuk} onClick={() => pakai(u.id)} className={aksi}>
                  Pakai
                </button>
              )}
              {usaha.length > 1 && (
                <button type="button" disabled={sibuk} onClick={() => hapus(u)} className={`${aksi} border-red-200 text-red-600`}>
                  Hapus
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
