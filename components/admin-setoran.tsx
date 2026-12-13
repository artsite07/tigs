"use client";

import { useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { putuskanSetoran, simpanKunci } from "@/app/admin/setoran/actions";
import { rupiah } from "@/lib/pesanan";
import type { TransferAdmin } from "@/lib/admin-setoran";

const WARNA = { menunggu: "bg-amber-100 text-amber-800", terkonfirmasi: "bg-emerald-100 text-emerald-800", ditolak: "bg-red-100 text-red-700" } as const;
const tgl = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));

export function BarisTransfer({ t }: { t: TransferAdmin }) {
  const [sibuk, mulai] = useTransition();
  const [tolak, setTolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const putus = (setuju: boolean) =>
    mulai(async () => {
      const { error } = await putuskanSetoran(t.id, setuju, alasan);
      if (error) notif.gagal(error);
      else notif.sukses(setuju ? "Setoran dikonfirmasi" : "Setoran ditolak");
    });
  return (
    <li className="kartu flex flex-col gap-3 p-4 sm:flex-row">
      {t.bukti ? (
        <a href={t.bukti} target="_blank" rel="noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.bukti} alt="Bukti transfer" className="h-40 w-full rounded-2xl object-cover sm:w-32" />
        </a>
      ) : (
        <p className="grid h-40 w-full place-items-center rounded-2xl bg-slate-100 text-xs text-slate-400 sm:w-32">Tanpa gambar</p>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium">{t.usaha}</p>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${WARNA[t.status]}`}>{t.status}</span>
        </div>
        <p className="text-lg font-semibold tabular-nums">{rupiah(t.jumlah)}</p>
        <p className="text-xs text-slate-400">{tgl(t.created_at)}</p>
        {t.catatan && <p className="mt-1 text-xs text-red-600">{t.catatan}</p>}
        {t.status === "menunggu" && (
          <div className="mt-3 space-y-2">
            {tolak && <input value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Alasan penolakan" maxLength={200} className="isian w-full" />}
            <div className="flex gap-2">
              {!tolak && <button disabled={sibuk} onClick={() => putus(true)} className="rounded-full aksen-bg px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50">Konfirmasi</button>}
              <button disabled={sibuk} onClick={() => (tolak ? putus(false) : setTolak(true))} className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-red-600 hover:bg-slate-50 disabled:opacity-50">
                {tolak ? "Kirim penolakan" : "Tolak"}
              </button>
              {tolak && <button onClick={() => setTolak(false)} className="rounded-full px-3 py-1.5 text-sm text-slate-500">Batal</button>}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

export function PengaturanKunci({ aktif, toleransi }: { aktif: boolean; toleransi: number }) {
  const [on, setOn] = useState(aktif);
  const [hari, setHari] = useState(String(toleransi));
  const [sibuk, mulai] = useTransition();
  return (
    <div className="kartu p-4">
      <h2 className="judul-bagian">Penguncian otomatis</h2>
      <p className="mt-2 text-sm text-slate-500">
        {on ? "Aktif: usaha yang melewati tenggat + toleransi dikunci (hanya usaha itu)." : "Nonaktif (masa pemantauan): tidak ada usaha yang dikunci, tenggat tetap dihitung."}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="size-4" /> Aktifkan kunci
        </label>
        <label className="flex items-center gap-2 text-sm">
          Toleransi
          <input type="number" min={0} max={60} value={hari} onChange={(e) => setHari(e.target.value)} className="isian w-20" /> hari
        </label>
        <button
          disabled={sibuk}
          onClick={() => mulai(async () => {
            const { error } = await simpanKunci(on, Number(hari));
            if (error) notif.gagal(error);
            else notif.sukses("Pengaturan disimpan");
          })}
          className="rounded-full aksen-bg px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Simpan
        </button>
      </div>
    </div>
  );
}
