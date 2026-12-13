"use client";

import { useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { IZIN, type Izin } from "@/lib/akses";
import { hapusKaryawan, simpanKaryawan, tambahKaryawan } from "@/app/dashboard/pengaturan/karyawan/actions";

type Baris = { id: string; email: string; nama: string | null; izin: Izin[] };

const kotak = "mt-4 kartu p-4";
const input = "w-full isian ";
const tombol = "shrink-0 rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50";

function PilihIzin({ nilai, ubah }: { nilai: Izin[]; ubah: (x: Izin[]) => void }) {
  return (
    <fieldset>
      <legend className="text-xs font-medium text-slate-500">Menu yang boleh diakses</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {IZIN.map((i) => {
          const aktif = nilai.includes(i.kunci);
          return (
            <label
              key={i.kunci}
              className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
                aktif ? "border-(--aksen) bg-lembut text-(--aksen)" : "border-slate-200 text-slate-600"
              }`}
            >
              <input
                type="checkbox"
                checked={aktif}
                onChange={() => ubah(aktif ? nilai.filter((k) => k !== i.kunci) : [...nilai, i.kunci])}
                className="size-4 accent-(--aksen)"
              />
              {i.nama}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function TambahKaryawan() {
  const [email, setEmail] = useState("");
  const [nama, setNama] = useState("");
  const [sandi, setSandi] = useState("");
  const [izin, setIzin] = useState<Izin[]>([]);
  const [sibuk, mulai] = useTransition();

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    mulai(async () => {
      const h = await tambahKaryawan({ email, nama, sandi, izin });
      if (h.error) return notif.gagal(h.error);
      notif.sukses(h.ok ?? "Karyawan ditambahkan");
      setEmail("");
      setNama("");
      setSandi("");
      setIzin([]);
    });
  };

  return (
    <form onSubmit={kirim} className={kotak}>
      <h2 className="judul-bagian">Tambah karyawan</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-slate-500">
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" placeholder="karyawan@email.com" className={`${input} mt-1 text-slate-900`} />
        </label>
        <label className="text-xs font-medium text-slate-500">
          Nama (opsional)
          <input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={80} className={`${input} mt-1 text-slate-900`} />
        </label>
        <label className="text-xs font-medium text-slate-500 sm:col-span-2">
          Kata sandi (minimal 8 karakter)
          <input type="password" required minLength={8} value={sandi} onChange={(e) => setSandi(e.target.value)} autoComplete="new-password" className={`${input} mt-1 text-slate-900`} />
        </label>
      </div>
      <div className="mt-3">
        <PilihIzin nilai={izin} ubah={setIzin} />
      </div>
      <button disabled={sibuk} className={`${tombol} mt-4`}>
        {sibuk ? "Menyimpan..." : "Tambah"}
      </button>
    </form>
  );
}

function BarisKaryawan({ k }: { k: Baris }) {
  const [buka, setBuka] = useState(false);
  const [izin, setIzin] = useState<Izin[]>(k.izin);
  const [sandi, setSandi] = useState("");
  const [sibuk, mulai] = useTransition();

  const simpan = () =>
    mulai(async () => {
      const h = await simpanKaryawan(k.id, izin, sandi);
      if (h.error) return notif.gagal(h.error);
      notif.sukses(h.ok ?? "Disimpan");
      setSandi("");
      setBuka(false);
    });

  const hapus = () => {
    if (!confirm(`Hapus karyawan ${k.email}? Akun loginnya ikut dihapus.`)) return;
    mulai(async () => {
      const h = await hapusKaryawan(k.id);
      if (h.error) notif.gagal(h.error);
      else notif.sukses("Karyawan dihapus");
    });
  };

  const nama = (x: Izin) => IZIN.find((i) => i.kunci === x)?.nama ?? x;

  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{k.nama || k.email}</p>
          {k.nama && <p className="truncate text-xs text-slate-500">{k.email}</p>}
          <p className="mt-1 text-xs text-slate-500">{k.izin.length ? k.izin.map(nama).join(", ") : "Belum diberi akses"}</p>
        </div>
        <button
          type="button"
          onClick={() => setBuka((b) => !b)}
          aria-expanded={buka}
          className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          {buka ? "Tutup" : "Atur"}
        </button>
      </div>
      {buka && (
        <div className="mt-3 space-y-3 rounded-2xl bg-slate-50 p-3">
          <PilihIzin nilai={izin} ubah={setIzin} />
          <label className="block text-xs font-medium text-slate-500">
            Kata sandi baru (kosongkan jika tidak diganti)
            <input type="password" minLength={8} value={sandi} onChange={(e) => setSandi(e.target.value)} autoComplete="new-password" className={`${input} mt-1 bg-white text-slate-900`} />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={sibuk} onClick={simpan} className={tombol}>
              Simpan
            </button>
            <button type="button" disabled={sibuk} onClick={hapus} className="rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-600 disabled:opacity-50">
              Hapus karyawan
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export function DaftarKaryawan({ data }: { data: Baris[] }) {
  return (
    <section className={kotak}>
      <h2 className="judul-bagian">Karyawan ({data.length})</h2>
      {data.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Belum ada karyawan.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {data.map((k) => (
            <BarisKaryawan key={`${k.id}:${k.izin.join(",")}`} k={k} />
          ))}
        </ul>
      )}
    </section>
  );
}
