"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { notif } from "@/components/notifikasi";
import { Bintang } from "@/components/bintang";
import { createClient } from "@/lib/supabase/client";
import { ambilMasukan, waktuMasukan, type Masukan } from "@/lib/masukan";
import { hapusMasukan, tandaiDibaca } from "@/app/dashboard/masukan/actions";

// Kotak masuk masukan pelanggan: nilai bintang + saran, terbaru di atas. Realtime + cek cadangan.
export default function DaftarMasukan({ awal, usahaId }: { awal: Masukan[]; usahaId: string }) {
  const [data, setData] = useState(awal);
  const [yakin, setYakin] = useState<number | null>(null); // id yang menunggu konfirmasi hapus
  const db = useMemo(() => createClient(), []);
  const id = useId();
  const urut = useRef(0);

  const muat = useCallback(async () => {
    const ke = ++urut.current;
    try {
      const baru = await ambilMasukan(db, usahaId);
      if (ke === urut.current) setData(baru);
    } catch {
      // koneksi putus sesaat; pembaruan berikutnya menyusul
    }
  }, [db, usahaId]);

  useEffect(() => {
    let langsung = false;
    let batal = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    queueMicrotask(muat);
    const ch = db
      .channel(`daftar-masukan-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "masukan", filter: `usaha_id=eq.${usahaId}` }, muat)
      .subscribe((s) => {
        langsung = s === "SUBSCRIBED";
        if (langsung) muat();
      });
    const jadwal = () => {
      timer = setTimeout(async () => {
        if (document.visibilityState === "visible") await muat();
        if (!batal) jadwal();
      }, langsung ? 20000 : 4000);
    };
    jadwal();
    const kembali = () => {
      if (document.visibilityState === "visible") muat();
    };
    document.addEventListener("visibilitychange", kembali);
    return () => {
      batal = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", kembali);
      db.removeChannel(ch);
    };
  }, [db, muat, usahaId, id]);

  const belum = data.filter((m) => !m.dibaca).length;
  const rata = data.length ? data.reduce((a, m) => a + m.nilai, 0) / data.length : 0;

  const baca = async (mid?: number) => {
    const h = await tandaiDibaca(mid);
    if (h.error) return notif.gagal(h.error);
    await muat();
  };
  const hapus = async (mid: number) => {
    if (yakin !== mid) return setYakin(mid);
    setYakin(null);
    const h = await hapusMasukan(mid);
    if (h.error) return notif.gagal(h.error);
    notif.sukses("Masukan dihapus");
    await muat();
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Masukan</h1>
          <p className="mt-1 text-sm text-slate-500">Nilai dan saran dari pelanggan lewat halaman pesan.</p>
        </div>
        {belum > 0 && (
          <button onClick={() => baca()} className="mt-1.5 shrink-0 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition active:scale-95">
            Tandai semua dibaca
          </button>
        )}
      </div>

      {data.length > 0 && (
        <div className="mt-6 kartu flex items-center gap-4 px-5 py-4">
          <p className="text-4xl font-bold tracking-tight tabular-nums">{rata.toFixed(1).replace(".", ",")}</p>
          <div>
            <Bintang n={Math.round(rata)} kelas="size-5" />
            <p className="mt-0.5 text-xs text-slate-500">{data.length} masukan</p>
          </div>
        </div>
      )}

      {data.length === 0 ? (
        <div className="mt-6 kartu px-6 py-16 text-center">
          <p className="font-medium text-slate-700">Belum ada masukan</p>
          <p className="mt-1 text-sm text-slate-400">Masukan dari tombol “Masukan” di halaman pelanggan akan muncul di sini.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {data.map((m) => (
            <li key={m.id} className="kartu p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Bintang n={m.nilai} />
                  {!m.dibaca && <span className="aksen-bg rounded-full px-2 py-0.5 text-[10px] font-bold">Baru</span>}
                </div>
                <p className="shrink-0 text-xs text-slate-400">
                  {m.meja} · {waktuMasukan(m.dibuat)}
                </p>
              </div>
              {m.isi && <p className="mt-2 text-sm break-words whitespace-pre-wrap text-slate-800">{m.isi}</p>}
              <div className="mt-3 flex justify-end gap-2 text-sm font-medium">
                {!m.dibaca && (
                  <button onClick={() => baca(m.id)} className="rounded-full bg-slate-100 px-3.5 py-1 text-slate-600 transition active:scale-95">
                    Tandai dibaca
                  </button>
                )}
                <button
                  onClick={() => hapus(m.id)}
                  onBlur={() => setYakin((y) => (y === m.id ? null : y))}
                  className={`rounded-full px-3.5 py-1 transition active:scale-95 ${yakin === m.id ? "bg-red-600 text-white" : "bg-slate-100 text-red-600"}`}
                >
                  {yakin === m.id ? "Yakin hapus?" : "Hapus"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
