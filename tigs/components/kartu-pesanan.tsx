"use client";

import { useSyncExternalStore } from "react";
import { AKTIF, jam, rupiah, type Pesanan, type Status } from "@/lib/pesanan";

const UI: Record<Status, { label: string; badge: string }> = {
  baru: { label: "Baru", badge: "bg-lembut text-(--aksen)" },
  diproses: { label: "Diproses", badge: "bg-amber-50 text-amber-700" },
  siap: { label: "Siap diantar", badge: "bg-emerald-50 text-emerald-700" },
  selesai: { label: "Selesai", badge: "bg-slate-100 text-slate-600" },
  batal: { label: "Batal", badge: "bg-red-50 text-red-600" },
};

const LANJUT: Partial<Record<Status, { label: string; ke: Status }>> = {
  baru: { label: "Proses", ke: "diproses" },
  diproses: { label: "Siap diantar", ke: "siap" },
  siap: { label: "Selesaikan", ke: "selesai" },
};

const TIK = 30_000;
// Waktu berdetak tiap 30 dtk; 0 di server agar hidrasi konsisten.
function useTik() {
  return useSyncExternalStore(
    (cb) => {
      const t = setInterval(cb, TIK);
      return () => clearInterval(t);
    },
    () => Math.floor(Date.now() / TIK),
    () => 0,
  );
}

function lama(mnt: number) {
  return mnt < 60 ? `${mnt} mnt` : `${Math.floor(mnt / 60)} j ${mnt % 60} mnt`;
}

export default function KartuPesanan({
  p,
  onUbah,
}: {
  p: Pesanan;
  onUbah: (id: string, status: Status) => void;
}) {
  const tik = useTik();
  const ui = UI[p.status];
  const lanjut = LANJUT[p.status];
  const aktif = AKTIF.includes(p.status);
  const mnt = tik ? Math.max(0, Math.floor((tik * TIK - Date.parse(p.created_at)) / 60000)) : null;
  const adminPelanggan = p.admin_ditanggung === "pelanggan" ? p.biaya_admin : 0; // ikut dibayar pelanggan
  const telat = aktif && mnt !== null && mnt >= 15;

  return (
    <article className={"kartu flex flex-col p-5"}>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold leading-tight">{p.meja?.nama ?? "Tanpa meja"}</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            #{p.nomor} · {jam(p.created_at)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ui.badge}`}>{ui.label}</span>
          {aktif && mnt !== null && (
            <span className={`text-xs font-medium ${telat ? "text-red-600" : "text-slate-400"}`}>{lama(mnt)}</span>
          )}
        </div>
      </header>

      <ul className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
        {p.item_pesanan.map((i) => (
          <li key={i.id} className="flex items-start justify-between gap-3 text-sm">
            <div>
              <span className="font-semibold text-slate-900">{i.jumlah}×</span> {i.nama}
              {i.catatan && <p className="text-xs italic text-slate-400">{i.catatan}</p>}
            </div>
            <span className="shrink-0 text-slate-500">{rupiah(i.harga * i.jumlah)}</span>
          </li>
        ))}
      </ul>

      {p.catatan && (
        <p className="mt-3 rounded-2xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Catatan: {p.catatan}</p>
      )}

      <footer className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-400">Total</p>
          <p className="font-semibold">{rupiah(p.total + adminPelanggan)}</p>
          {adminPelanggan > 0 && <p className="text-xs text-slate-400">termasuk biaya admin {rupiah(adminPelanggan)}</p>}
        </div>
        {aktif && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => confirm(`Batalkan pesanan #${p.nomor}?`) && onUbah(p.id, "batal")}
              className="rounded-full px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
            >
              Batal
            </button>
            {lanjut && (
              <button
                onClick={() => onUbah(p.id, lanjut.ke)}
                className="rounded-full aksen-bg px-4 py-2 text-sm font-semibold text-white shadow-md shadow-black/15 transition hover:brightness-110 active:scale-[0.98]"
              >
                {lanjut.label}
              </button>
            )}
          </div>
        )}
      </footer>
    </article>
  );
}
