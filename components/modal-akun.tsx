"use client";

import { useActionState, useEffect, useRef } from "react";
import { simpanNama, ubahSandi } from "@/app/akun/actions";
import { PesanHasil } from "@/components/notifikasi";
import { useKunciScroll, useTutupLuar } from "@/lib/modal";

const input = "isian w-full";
const tombol = "aksen-bg rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50";

// "Akun saya" sebagai modal: bisa dibuka di halaman mana pun tanpa pindah ke dashboard.
export default function ModalAkun({ nama, email, onTutup }: { nama: string; email: string; onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [hNama, aksiNama, sibukNama] = useActionState(simpanNama, {});
  const [hSandi, aksiSandi, sibukSandi] = useActionState(ubahSandi, {});
  useKunciScroll();
  const luar = useTutupLuar(onTutup);

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  return (
    <dialog ref={dlg} aria-label="Akun saya" onCancel={(e) => e.preventDefault()} {...luar} className="modal-masuk lembar max-w-sm">
      <div className="flex items-center justify-between gap-3 px-6 pt-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Akun saya</h2>
          <p className="truncate text-xs text-slate-500">{email}</p>
        </div>
        <button type="button" onClick={onTutup} aria-label="Tutup" className="tutup">
          ×
        </button>
      </div>
      <form action={aksiNama} className="px-6 pt-5">
        <label htmlFor="akun-nama" className="text-sm font-medium">Nama</label>
        <div className="mt-2 flex gap-2">
          <input id="akun-nama" name="nama" required defaultValue={nama} className={input} />
          <button disabled={sibukNama} className={tombol}>Simpan</button>
        </div>
        <PesanHasil h={hNama} />
      </form>
      <form action={aksiSandi} className="mt-5 border-t border-slate-100 px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <p className="text-sm font-medium">Ganti kata sandi</p>
        <div className="mt-2 grid gap-2">
          <input name="sandi" type="password" autoComplete="new-password" minLength={8} required placeholder="Kata sandi baru" aria-label="Kata sandi baru" className={input} />
          <input name="ulang" type="password" autoComplete="new-password" minLength={8} required placeholder="Ulangi kata sandi" aria-label="Ulangi kata sandi" className={input} />
        </div>
        <button disabled={sibukSandi} className={`${tombol} mt-3 w-full`}>Ganti kata sandi</button>
        <PesanHasil h={hSandi} />
      </form>
    </dialog>
  );
}
