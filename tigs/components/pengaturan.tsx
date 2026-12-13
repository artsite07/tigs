"use client";

import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import QRCode from "qrcode";
import KartuQr from "./kartu-qr";
import { notif, PesanHasil } from "@/components/notifikasi";
import { hapusMeja, hapusSemuaMeja, simpanNama, tambahMeja, ubahSandi, type Hasil } from "@/app/dashboard/pengaturan/actions";

const kotak = "mt-4 kartu p-4";
const input = "w-full isian ";
const tombol = "shrink-0 rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50";

function Pesan({ h }: { h: Hasil }) {
  return <PesanHasil h={h} />;
}

export function FormNama({ nama }: { nama: string }) {
  const [h, aksi, sibuk] = useActionState(simpanNama, {});
  return (
    <form action={aksi} className={kotak}>
      <h2 className="judul-bagian">Nama</h2>
      <div className="mt-3 flex gap-2">
        <input name="nama" aria-label="Nama" required defaultValue={nama} className={input} />
        <button disabled={sibuk} className={tombol}>Simpan</button>
      </div>
      <Pesan h={h} />
    </form>
  );
}

function alamatPesan(id: string) {
  return `${window.location.origin}/pesan/${id}`;
}

function LihatQr({ m, usaha, logo, onTutup }: { m: { id: string; nama: string }; usaha: string; logo: string | null; onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  useKunciScroll();
  const luar = useTutupLuar(onTutup);

  return (
    <dialog
      ref={dlg}
      aria-label={`QR ${m.nama}`}
      onCancel={(e) => e.preventDefault()}
      {...luar}
      className="modal-masuk lembar max-w-sm"
    >
      <div className="flex justify-end px-4 pt-3">
        <button type="button" onClick={onTutup} aria-label="Tutup" className="tutup">
          ×
        </button>
      </div>
      <div className="px-4 pb-4">
        <KartuQr mejaId={m.id} nama={m.nama} usaha={usaha} logo={logo} />
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 px-4 py-3">
        <Link href={`/cetak-qr?ids=${m.id}`} target="_blank" className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white">
          Cetak
        </Link>
      </div>
    </dialog>
  );
}

function BarisTempat({ m, dipilih, ganti, usaha, logo }: { m: { id: string; nama: string }; dipilih: boolean; ganti: () => void; usaha: string; logo: string | null }) {
  const [svg, setSvg] = useState("");
  const [lihat, setLihat] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => {
    let batal = false;
    QRCode.toString(alamatPesan(m.id), { type: "svg", margin: 0, errorCorrectionLevel: "M" }).then((x) => {
      if (!batal) setSvg(x);
    });
    return () => {
      batal = true;
    };
  }, [m.id]);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(alamatPesan(m.id));
      setTersalin(true);
      setTimeout(() => setTersalin(false), 1500);
      notif.sukses("Link disalin");
    } catch {
      notif.gagal("Gagal menyalin, salin manual dari alamat halaman pesan.");
    }
  };

  const aksi = "rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50";

  return (
    <li className="flex items-center gap-3 py-3">
      <input type="checkbox" aria-label={`Pilih ${m.nama}`} checked={dipilih} onChange={ganti} className="size-4 shrink-0 accent-(--aksen)" />
      <div
        className="size-16 shrink-0 rounded-2xl border border-slate-200 bg-white p-1.5 [&>svg]:h-full [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.nama}</span>
      <button type="button" onClick={() => setLihat(true)} className={aksi}>
        Lihat
      </button>
      <button type="button" onClick={salin} className={aksi}>
        {tersalin ? "Tersalin" : "Salin"}
      </button>
      <Link href={`/cetak-qr?ids=${m.id}`} target="_blank" className={aksi}>
        Cetak
      </Link>
      {lihat && <LihatQr m={m} usaha={usaha} logo={logo} onTutup={() => setLihat(false)} />}
    </li>
  );
}

export function KelolaMeja({ meja, usaha, logo }: { meja: { id: string; nama: string }[]; usaha: string; logo: string | null }) {
  const [h, aksi, sibuk] = useActionState(tambahMeja, {});
  const [menghapus, mulai] = useTransition();
  const [dipilih, setDipilih] = useState<string[]>([]);

  // buang pilihan yang barisnya sudah hilang
  const ada = dipilih.filter((id) => meja.some((m) => m.id === id));
  const semua = meja.length > 0 && ada.length === meja.length;

  const ganti = (id: string) => setDipilih((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const pilihSemua = () => setDipilih(semua ? [] : meja.map((m) => m.id));

  const jalankan = (tanya: string, kerja: () => Promise<Hasil>) => {
    if (!confirm(tanya)) return;
    mulai(async () => {
      const { error } = await kerja();
      if (error) notif.gagal(`Gagal menghapus: ${error}`);
      else {
        setDipilih([]);
        notif.sukses("Tempat dihapus");
      }
    });
  };

  const hapusTerpilih = () =>
    jalankan(`Hapus ${ada.length} tempat yang dipilih? Riwayat pesanannya tetap ada, tanpa nama tempat.`, () => hapusMeja(ada));
  const hapusSemua = () =>
    jalankan(`Hapus SEMUA ${meja.length} tempat? Riwayat pesanannya tetap ada, tanpa nama tempat.`, () => hapusSemuaMeja());

  const kecil = "rounded-full border px-3 py-1.5 text-sm font-medium disabled:opacity-40";

  return (
    <section className={kotak}>
      <h2 className="judul-bagian">Tempat</h2>
      <form action={aksi} className="mt-3 grid gap-3 sm:grid-cols-[1fr_6rem_6rem]">
        <label className="text-xs font-medium text-slate-500">
          Nama tempat
          <input name="nama" required defaultValue="Meja" placeholder="Meja, Parkir, Kamar..." className={`${input} mt-1 text-slate-900`} />
        </label>
        <label className="text-xs font-medium text-slate-500">
          Nomor awal
          <input name="awal" type="number" min={0} defaultValue={1} required className={`${input} mt-1 text-slate-900`} />
        </label>
        <label className="text-xs font-medium text-slate-500">
          Jumlah
          <input name="jumlah" type="number" min={1} max={200} defaultValue={1} required className={`${input} mt-1 text-slate-900`} />
        </label>
        <div className="sm:col-span-3">
          <button disabled={sibuk} className={tombol}>Tambah</button>
          <span className="ml-3 text-xs text-slate-500">Contoh: Parkir, awal 1, jumlah 10 → Parkir 1 sampai Parkir 10.</span>
        </div>
      </form>
      <Pesan h={h} />

      {meja.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Belum ada tempat.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <label className="mr-auto flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={semua} onChange={pilihSemua} className="size-4 accent-(--aksen)" />
              Pilih semua ({ada.length}/{meja.length})
            </label>
            <Link
              href={ada.length ? `/cetak-qr?ids=${ada.join(",")}` : "/cetak-qr"}
              target="_blank"
              className={`${kecil} border-(--aksen) text-(--aksen)`}
            >
              {ada.length ? `Cetak QR terpilih (${ada.length})` : "Cetak QR semua"}
            </Link>
            <button disabled={menghapus || ada.length === 0} onClick={hapusTerpilih} className={`${kecil} border-red-200 text-red-600`}>
              Hapus terpilih
            </button>
            <button disabled={menghapus} onClick={hapusSemua} className={`${kecil} border-red-600 bg-red-600 text-white`}>
              Hapus semua
            </button>
          </div>
          <ul className="mt-2 divide-y divide-slate-100">
            {meja.map((m) => (
              <BarisTempat key={m.id} m={m} dipilih={ada.includes(m.id)} ganti={() => ganti(m.id)} usaha={usaha} logo={logo} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function FormSandi() {
  const [h, aksi, sibuk] = useActionState(ubahSandi, {});
  return (
    <form action={aksi} className={kotak}>
      <h2 className="judul-bagian">Ganti kata sandi</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <input name="sandi" type="password" autoComplete="new-password" minLength={8} required placeholder="Kata sandi baru" aria-label="Kata sandi baru" className={input} />
        <input name="ulang" type="password" autoComplete="new-password" minLength={8} required placeholder="Ulangi kata sandi" aria-label="Ulangi kata sandi" className={input} />
      </div>
      <button disabled={sibuk} className={`${tombol} mt-3`}>Ganti kata sandi</button>
      <Pesan h={h} />
    </form>
  );
}
