"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { createClient } from "@/lib/supabase/client";
import { AKTIF, ambilPesanan, type Pesanan, type Status } from "@/lib/pesanan";
import { ubahStatus } from "@/app/dashboard/actions";
import { useJumlahMasuk } from "@/components/pantau-masuk";
import KartuPesanan from "./kartu-pesanan";

type Tab = "aktif" | Status;

const TABS: { id: Tab; label: string }[] = [
  { id: "aktif", label: "Aktif" },
  { id: "baru", label: "Baru" },
  { id: "diproses", label: "Diproses" },
  { id: "siap", label: "Siap" },
  { id: "selesai", label: "Selesai" },
  { id: "batal", label: "Batal" },
];

const cocok = (p: Pesanan, t: Tab) => (t === "aktif" ? AKTIF.includes(p.status) : p.status === t);

export default function PapanPesanan({ awal, usahaId }: { awal: Pesanan[]; usahaId: string }) {
  const [data, setData] = useState(awal);
  const [tab, setTab] = useState<Tab>("aktif");
  const [langsung, setLangsung] = useState(false);
  const [, mulai] = useTransition();
  const db = useMemo(() => createClient(), []);
  const id = useId();
  const urut = useRef(0);
  const { versiPesanan, segarkanPesanan, setPesanan } = useJumlahMasuk();

  // Jawaban yang datang terlambat (kalah cepat dari muat berikutnya) dibuang agar data baru tidak tertimpa data lama.
  const muat = useCallback(async () => {
    const ke = ++urut.current;
    try {
      const baru = await ambilPesanan(db, usahaId);
      if (ke === urut.current) setData(baru);
    } catch {
      // koneksi putus sesaat; pembaruan berikutnya akan menyusul
    }
  }, [db, usahaId]);

  // Muat segar saat halaman dibuka (data awal dari server bisa sudah usang, mis. dari cache navigasi),
  // lalu dengarkan realtime + cek berkala sebagai cadangan.
  useEffect(() => {
    let langsungSaatIni = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let batal = false;
    queueMicrotask(muat);
    const ch = db
      .channel(`papan-pesanan-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pesanan", filter: `usaha_id=eq.${usahaId}` }, muat)
      .on("postgres_changes", { event: "*", schema: "public", table: "item_pesanan" }, muat)
      .subscribe((s) => {
        langsungSaatIni = s === "SUBSCRIBED";
        setLangsung(langsungSaatIni);
        if (langsungSaatIni) muat(); // kejar yang terlewat saat belum/terputus tersambung
      });
    const jadwal = () => {
      timer = setTimeout(async () => {
        if (document.visibilityState === "visible") await muat();
        if (!batal) jadwal();
      }, langsungSaatIni ? 20000 : 4000);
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
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", kembali);
      window.removeEventListener("focus", kembali);
      window.removeEventListener("online", kembali);
      db.removeChannel(ch);
    };
  }, [db, muat, usahaId, id]);

  // Pemantau navigasi mendeteksi perubahan → papan ikut memuat ulang (dua jalur saling menutup).
  useEffect(() => {
    if (versiPesanan > 0) queueMicrotask(muat);
  }, [versiPesanan, muat]);

  function ubah(idPesanan: string, status: Status) {
    const berikut = data.map((p) => (p.id === idPesanan ? { ...p, status } : p));
    setData(berikut);
    setPesanan(berikut.filter((p) => AKTIF.includes(p.status)).length); // lencana navigasi berubah seketika
    mulai(async () => {
      const { error } = await ubahStatus(idPesanan, status);
      if (error) notif.gagal(`Gagal mengubah status: ${error}`);
      else notif.sukses("Status diperbarui");
      await muat();
      segarkanPesanan();
    });
  }

  const tampil = data.filter((p) => cocok(p, tab));
  if (tab === "selesai" || tab === "batal") tampil.reverse(); // terbaru dulu

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Pesanan</h1>
          <p className="mt-1 text-sm text-slate-500">Pesanan dari QR meja, terlama di paling depan.</p>
        </div>
        <span
          className={`mt-1.5 flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs font-medium ${
            langsung ? "border-emerald-200 text-emerald-700" : "border-slate-200 text-slate-400"
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${langsung ? "animate-pulse bg-emerald-500" : "bg-slate-300"}`} />
          {langsung ? "Langsung" : "Menyambung"}
        </span>
      </div>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        {TABS.map((t) => {
          const n = data.filter((p) => cocok(p, t.id)).length;
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                on
                  ? "border-transparent aksen-bg"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 text-xs ${
                  on ? "bg-white/20" : t.id === "baru" && n > 0 ? "aksen-bg text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>

      {tampil.length === 0 ? (
        <div className="mt-6 kartu px-6 py-16 text-center">
          <p className="font-medium text-slate-700">Belum ada pesanan di sini</p>
          <p className="mt-1 text-sm text-slate-400">Pesanan dari scan QR meja akan muncul otomatis.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {tampil.map((p) => (
            <KartuPesanan key={p.id} p={p} onUbah={ubah} />
          ))}
        </div>
      )}
    </div>
  );
}
