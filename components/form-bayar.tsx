"use client";

import { useRef, useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { kirimSetoran } from "@/app/dashboard/pengaturan/setoran/actions";
import { unggahBukti } from "@/lib/bukti";
import { rupiah } from "@/lib/pesanan";
import { MIN_SETOR } from "@/lib/tagihan";
import { createClient } from "@/lib/supabase/client";

// Form kirim bukti transfer manual. Dipakai di halaman Setoran dan layar terkunci.
export default function FormBayar({ usahaId, terutang, menunggu }: { usahaId: string; terutang: number; menunggu: boolean }) {
  const [jumlah, setJumlah] = useState(String(terutang));
  const [berkas, setBerkas] = useState<File | null>(null);
  const [sibuk, mulai] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  if (menunggu) return <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">Bukti transfer sedang diperiksa super admin.</p>;
  if (terutang < MIN_SETOR) return <p className="mt-3 text-sm text-slate-500">Setoran dibuka mulai {rupiah(MIN_SETOR)}.</p>;

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.trunc(Number(jumlah));
    if (!(n >= MIN_SETOR) || n > terutang) return notif.gagal(`Isi jumlah ${rupiah(MIN_SETOR)} sampai ${rupiah(terutang)}.`);
    if (!berkas) return notif.gagal("Pilih gambar bukti transfer.");
    mulai(async () => {
      const db = createClient();
      let path = "";
      try {
        path = await unggahBukti(db, usahaId, berkas);
      } catch (err) {
        return notif.gagal(err instanceof Error ? err.message : "Gagal mengunggah bukti.");
      }
      const { error } = await kirimSetoran(n, path);
      if (error) {
        await db.storage.from("bukti").remove([path]);
        return notif.gagal(error);
      }
      notif.sukses("Bukti terkirim, menunggu konfirmasi");
      setBerkas(null);
      if (input.current) input.current.value = "";
    });
  };

  return (
    <form onSubmit={kirim} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
      <p className="text-sm text-slate-500">Transfer manual ke rekening Tigs, lalu unggah bukti transfernya.</p>
      <label className="block text-sm font-medium">
        Jumlah transfer (Rp)
        <input type="number" inputMode="numeric" min={MIN_SETOR} max={terutang} value={jumlah} onChange={(e) => setJumlah(e.target.value)} className="isian mt-1 w-full" />
        <span className="mt-1 block text-xs font-normal text-slate-400">Minimal {rupiah(MIN_SETOR)}, maksimal {rupiah(terutang)}.</span>
      </label>
      <label className="block text-sm font-medium">
        Bukti transfer (gambar)
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setBerkas(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" />
      </label>
      <button disabled={sibuk} className="rounded-full aksen-bg px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
        {sibuk ? "Mengirim..." : "Kirim bukti"}
      </button>
    </form>
  );
}
