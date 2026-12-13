"use client";

import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { useEffect, useRef, useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { simpanPenanggung } from "@/app/dashboard/pengaturan/setoran/actions";
import { rupiah } from "@/lib/pesanan";
import { BIAYA_ADMIN, type Penanggung } from "@/lib/setoran";

const PILIHAN: { nilai: Penanggung; judul: string; ket: string }[] = [
  {
    nilai: "pelanggan",
    judul: "Ditanggung pelanggan",
    ket: `${rupiah(BIAYA_ADMIN)} ditambahkan ke total pesanan dan ditampilkan sebelum pelanggan memesan.`,
  },
  {
    nilai: "toko",
    judul: "Ditanggung toko",
    ket: `Pelanggan tidak dikenai biaya. ${rupiah(BIAYA_ADMIN)} per pesanan tetap masuk setoran dan dibayar oleh toko.`,
  },
];

function Modal({ awal, onTutup }: { awal: Penanggung; onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [pilih, setPilih] = useState<Penanggung>(awal);
  const [sibuk, mulai] = useTransition();

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  useKunciScroll();
  const luar = useTutupLuar(onTutup, sibuk);

  return (
    <dialog
      ref={dlg}
      aria-labelledby="judul-biaya-admin"
      onCancel={(e) => e.preventDefault()}
      {...luar}
      className="modal-masuk lembar max-w-md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mulai(async () => {
            const { error } = await simpanPenanggung(pilih);
            if (error) notif.gagal(error);
            else {
              notif.sukses("Biaya admin disimpan");
              onTutup();
            }
          });
        }}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="judul-biaya-admin" className="text-lg font-semibold tracking-tight">Atur biaya admin</h2>
          <button type="button" onClick={onTutup} disabled={sibuk} aria-label="Tutup" className="tutup">
            ×
          </button>
        </div>

        <fieldset className="space-y-3 px-5 py-4">
          <legend className="text-sm text-slate-500">
            Biaya admin {rupiah(BIAYA_ADMIN)} per pesanan. Siapa yang menanggung?
          </legend>
          {PILIHAN.map((p) => (
            <label
              key={p.nilai}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-3 has-[:checked]:border-(--aksen) has-[:checked]:bg-lembut"
            >
              <input
                type="radio"
                name="penanggung"
                value={p.nilai}
                checked={pilih === p.nilai}
                onChange={() => setPilih(p.nilai)}
                className="mt-1 size-4"
              />
              <span>
                <span className="block text-sm font-medium">{p.judul}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{p.ket}</span>
              </span>
            </label>
          ))}
          <p className="text-xs text-slate-400">Berlaku untuk pesanan baru. Pesanan yang sudah masuk tidak berubah.</p>
        </fieldset>

        <div className="border-t border-slate-100 px-5 py-3">
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onTutup} disabled={sibuk} className="rounded-full px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
              Batal
            </button>
            <button disabled={sibuk} className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {sibuk ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

export default function AturBiayaAdmin({ ditanggung }: { ditanggung: Penanggung }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button onClick={() => setBuka(true)} className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-(--aksen) hover:bg-slate-50">
        Atur biaya admin
      </button>
      {buka && <Modal key={ditanggung} awal={ditanggung} onTutup={() => setBuka(false)} />}
    </>
  );
}
