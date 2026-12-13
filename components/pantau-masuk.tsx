"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notif } from "@/components/notifikasi";
import { createClient } from "@/lib/supabase/client";
import { bunyi, useBukaBunyi } from "@/lib/bunyi";
import { AKTIF } from "@/lib/pesanan";

// Satu pemantau untuk seluruh dashboard: angka lencana navigasi + bunyi saat ada yang baru masuk.
// jumlah = angka lencana, terbaru = nomor/id paling besar (naik = ada yang baru).
type Hasil = { jumlah: number; terbaru: number };
type Ambil = (db: SupabaseClient, usahaId: string) => Promise<Hasil>;

const ambilPesananAktif: Ambil = async (db, usahaId) => {
  const { data, count, error } = await db
    .from("pesanan")
    .select("nomor", { count: "exact" })
    .eq("usaha_id", usahaId)
    .in("status", AKTIF)
    .order("nomor", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  return { jumlah: count ?? 0, terbaru: Number(data?.[0]?.nomor ?? 0) };
};

const ambilMasukanBelum: Ambil = async (db, usahaId) => {
  const dasar = () => db.from("masukan").select("id", { count: "exact" }).eq("usaha_id", usahaId);
  // "terbaru" sengaja tanpa filter dibaca: masukan yang langsung ditandai dibaca tetap harus berbunyi.
  const [belum, akhir] = await Promise.all([dasar().eq("dibaca", false).limit(1), dasar().order("id", { ascending: false }).limit(1)]);
  const error = belum.error ?? akhir.error;
  if (error) throw new Error(error.message);
  return { jumlah: belum.count ?? 0, terbaru: Number(akhir.data?.[0]?.id ?? 0) };
};

const SELANG_LANGSUNG = 20000; // realtime tersambung: cek cadangan jarang
const SELANG_PUTUS = 4000; // realtime belum/tidak tersambung: cek rapat supaya angka tetap hidup

// Memantau satu tabel: angka lencana + "versi" (naik tiap ada perubahan; dipakai halaman lain untuk memuat ulang) + bunyi saat ada yang baru.
function useMasuk(aktif: boolean, usahaId: string, tabel: "pesanan" | "masukan", ambil: Ambil, onBaru: () => void) {
  const [jumlah, setJumlah] = useState(0);
  const [versi, setVersi] = useState(0);
  const muatRef = useRef<() => void>(() => {});
  const id = useId();
  useEffect(() => {
    if (!aktif) return;
    const db = createClient();
    let batal = false;
    let langsung = false;
    let terakhir: number | null = null; // null = belum pernah memuat (jangan berbunyi)
    let sidikLama: string | null = null;
    let urut = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const muat = async () => {
      const ke = ++urut;
      try {
        const h = await ambil(db, usahaId);
        if (batal || ke !== urut) return; // jawaban lama yang datang terlambat dibuang
        setJumlah(h.jumlah);
        const sidik = `${h.jumlah}:${h.terbaru}`;
        if (sidikLama !== null && sidik !== sidikLama) setVersi((v) => v + 1);
        sidikLama = sidik;
        if (terakhir !== null && h.terbaru > terakhir) onBaru();
        terakhir = Math.max(terakhir ?? 0, h.terbaru);
      } catch {
        // koneksi putus sesaat; pembaruan berikutnya menyusul
      }
    };
    muatRef.current = muat;
    muat();
    const ch = db
      .channel(`pantau-${tabel}-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: tabel, filter: `usaha_id=eq.${usahaId}` },
        () => {
          setVersi((v) => v + 1);
          muat();
        },
      )
      .subscribe((status) => {
        langsung = status === "SUBSCRIBED";
        if (langsung) muat(); // kejar yang terlewat selama belum tersambung / saat tersambung ulang
      });
    const jadwal = () => {
      timer = setTimeout(async () => {
        if (document.visibilityState === "visible") await muat();
        if (!batal) jadwal();
      }, langsung ? SELANG_LANGSUNG : SELANG_PUTUS);
    };
    jadwal();
    const kembali = () => {
      if (document.visibilityState === "visible") muat();
    };
    document.addEventListener("visibilitychange", kembali);
    window.addEventListener("focus", kembali);
    window.addEventListener("online", kembali);
    return () => {
      batal = true;
      muatRef.current = () => {};
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", kembali);
      window.removeEventListener("focus", kembali);
      window.removeEventListener("online", kembali);
      db.removeChannel(ch);
    };
  }, [aktif, usahaId, tabel, ambil, onBaru, id]);
  const segarkan = useCallback(() => muatRef.current(), []);
  return { jumlah, setJumlah, versi, segarkan };
}

const pesananBaru = () => {
  bunyi("pesanan");
  notif.info("Pesanan baru masuk");
};
const masukanBaru = () => {
  bunyi("masukan");
  notif.info("Masukan baru dari pelanggan");
};

type IsiKonteks = {
  pesanan: number;
  masukan: number;
  /** naik setiap ada perubahan pesanan (realtime/cek berkala); papan pesanan memuat ulang saat berubah */
  versiPesanan: number;
  /** minta hitung ulang angka lencana sekarang juga */
  segarkanPesanan: () => void;
  /** set angka lencana pesanan seketika (setelah ubah status di papan), lalu dikoreksi server */
  setPesanan: (n: number) => void;
};
const Konteks = createContext<IsiKonteks>({ pesanan: 0, masukan: 0, versiPesanan: 0, segarkanPesanan: () => {}, setPesanan: () => {} });
export const useJumlahMasuk = () => useContext(Konteks);

export default function PantauMasuk({ usahaId, pesanan, masukan, children }: { usahaId: string; pesanan: boolean; masukan: boolean; children: React.ReactNode }) {
  useBukaBunyi();
  const p = useMasuk(pesanan, usahaId, "pesanan", ambilPesananAktif, pesananBaru);
  const c = useMasuk(masukan, usahaId, "masukan", ambilMasukanBelum, masukanBaru);
  return (
    <Konteks value={{ pesanan: p.jumlah, masukan: c.jumlah, versiPesanan: p.versi, segarkanPesanan: p.segarkan, setPesanan: p.setJumlah }}>
      {children}
    </Konteks>
  );
}
