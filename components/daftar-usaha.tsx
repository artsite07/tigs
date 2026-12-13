"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { notif } from "@/components/notifikasi";
import { masukUsaha } from "@/app/usaha/actions";
import { tambahUsaha } from "@/app/dashboard/pengaturan/usaha/actions";
import { IZIN, type Izin } from "@/lib/akses";

export type UsahaKartu = { id: string; nama: string; logo: string | null };
type KartuIkut = UsahaKartu & { izin: Izin[] };

const ketIzin = (izin: Izin[]) => IZIN.filter((i) => izin.includes(i.kunci)).map((i) => i.nama).join(", ") || "Belum diberi akses";

const BATAS_CARI = 6; // kolom cari tampil bila usaha lebih dari ini

function Avatar({ u }: { u: UsahaKartu }) {
  return (
    <div className="cincin">
      {u.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={u.logo} alt="" className="size-12 rounded-full border-2 border-white bg-white object-cover sm:size-14" />
      ) : (
        <div className="aksen-bg flex size-12 items-center justify-center rounded-full border-2 border-white text-lg font-bold sm:size-14 sm:text-xl">
          {u.nama.trim()[0]?.toUpperCase()}
        </div>
      )}
    </div>
  );
}

const Panah = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5 transition group-hover:translate-x-0.5" aria-hidden>
    <path d="M7 4l6 6-6 6" />
  </svg>
);


// Modal tambah usaha: lembar bawah seperti modal lain di Tigs, tanpa blur.
function ModalTambah({ onTutup }: { onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [nama, setNama] = useState("");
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

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    mulai(async () => {
      const h = await tambahUsaha(nama);
      if (h.error) return notif.gagal(h.error);
      notif.sukses("Usaha ditambahkan");
      onTutup();
    });
  };

  return (
    <dialog ref={dlg} aria-labelledby="judul-tambah-usaha" onCancel={(e) => e.preventDefault()} {...luar} className="modal-masuk lembar max-w-md">
      <form onSubmit={kirim}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="judul-tambah-usaha" className="text-lg font-semibold tracking-tight">Tambah usaha atau cabang</h2>
          <button type="button" onClick={onTutup} disabled={sibuk} aria-label="Tutup" className="tutup">
            ×
          </button>
        </div>
        <div className="space-y-2 px-5 py-4">
          <label htmlFor="nama-usaha-baru" className="text-sm text-slate-500">Nama usaha</label>
          <input
            id="nama-usaha-baru"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
            autoFocus
            maxLength={80}
            placeholder="Contoh: Cabang Pasar Baru"
            className="isian w-full"
          />
          <p className="text-xs text-slate-400">Tiap usaha punya tempat, produk, pesanan, laporan, setoran, dan karyawan sendiri. Logo diatur di Profil setelah usahanya dibuka.</p>
        </div>
        <div className="border-t border-slate-100 px-5 py-3">
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onTutup} disabled={sibuk} className="rounded-full px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
              Batal
            </button>
            <button disabled={sibuk} className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {sibuk ? "Menambah..." : "Tambah"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

// Daftar usaha setelah login: kartu usaha (klik = masuk) + kartu "Tambah usaha".
// Bila akun ini karyawan di suatu usaha, muncul tab "Usaha saya" dan "Tempat kerja".
export default function DaftarUsaha({ usaha, ikut, aktifId }: { usaha: UsahaKartu[]; ikut: KartuIkut[]; aktifId: string }) {
  const [pilihTab, setTab] = useState<"milik" | "ikut">(usaha.length === 0 || ikut.some((u) => u.id === aktifId) ? "ikut" : "milik");
  const tab = ikut.length ? pilihTab : "milik";
  const daftar: (UsahaKartu & { izin?: Izin[] })[] = tab === "ikut" ? ikut : usaha;
  const [cari, setCari] = useState("");
  const [buka, setBuka] = useState(false);
  const [memuat, setMemuat] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();

  const tampil = daftar.filter((u) => u.nama.toLowerCase().includes(cari.trim().toLowerCase()));

  const masuk = (id: string) => {
    setMemuat(id);
    mulai(async () => {
      const h = await masukUsaha(id); // berhasil = redirect ke /dashboard; kembali hanya bila gagal
      if (h?.error) {
        notif.gagal(h.error);
        setMemuat(null);
      }
    });
  };

  return (
    <>
      {ikut.length > 0 && (
        <div role="tablist" aria-label="Jenis usaha" className="mt-6 inline-flex gap-1 rounded-full bg-slate-100 p-1">
          {([["milik", "Usaha saya", usaha.length], ["ikut", "Tempat kerja", ikut.length]] as const).map(([k, nama, n]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => {
                setTab(k);
                setCari("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${tab === k ? "aksen-bg" : "text-slate-600 hover:text-slate-900"}`}
            >
              {nama} <span className="opacity-70">{n}</span>
            </button>
          ))}
        </div>
      )}

      {daftar.length > BATAS_CARI && (
        <input
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          type="search"
          placeholder="Cari usaha..."
          aria-label="Cari usaha"
          className="isian mt-5 w-full sm:max-w-xs"
        />
      )}

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {tampil.map((u) => {
          const dipakai = u.id === aktifId;
          return (
            <li key={u.id}>
              <button
                type="button"
                disabled={sibuk}
                onClick={() => masuk(u.id)}
                className={`group kartu flex h-full w-full items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] disabled:opacity-60 sm:flex-col sm:items-start sm:gap-5 sm:p-5 ${
                  dipakai ? "ring-2 ring-(--aksen)" : ""
                }`}
              >
                <Avatar u={u} />
                <span className="min-w-0 flex-1 sm:w-full sm:flex-none">
                  <span className="block truncate text-base font-semibold tracking-tight">{u.nama}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">{u.izin ? ketIzin(u.izin) : dipakai ? "Terakhir dipakai" : "Usaha"}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-(--aksen) sm:mt-auto sm:w-full sm:justify-between sm:border-t sm:border-slate-100 sm:pt-3">
                  <span className="hidden sm:inline">
                    {memuat === u.id ? "Membuka..." : "Buka usaha"}
                  </span>
                  <Panah />
                </span>
              </button>
            </li>
          );
        })}

        {tab === "milik" && !cari && (
          <li>
            <button
              type="button"
              onClick={() => setBuka(true)}
              className="flex h-full min-h-24 w-full items-center gap-4 rounded-3xl border-2 border-dashed border-slate-200 p-4 text-left text-slate-500 transition hover:border-(--aksen) hover:bg-slate-50 hover:text-(--aksen) sm:min-h-44 sm:flex-col sm:items-start sm:justify-center sm:gap-3 sm:p-5"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-2xl leading-none sm:size-14">+</span>
              <span className="text-sm font-medium">Tambah usaha atau cabang</span>
            </button>
          </li>
        )}
      </ul>

      {buka && <ModalTambah onTutup={() => setBuka(false)} />}

      {cari && tampil.length === 0 && <p className="mt-6 text-sm text-slate-500">Tidak ada usaha bernama &ldquo;{cari}&rdquo;.</p>}
    </>
  );
}
