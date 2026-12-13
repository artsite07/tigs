"use client";

import { useKunciScroll, useTutupLuar } from "@/lib/modal";
import { useEffect, useRef, useState, useTransition } from "react";
import { notif } from "@/components/notifikasi";
import { simpanProduk } from "@/app/dashboard/produk/actions";
import { unggahGambar } from "@/lib/gambar";
import { rupiah } from "@/lib/pesanan";
import { BUCKET_PRODUK, hargaSetelahDiskon, urlGambar, type Produk, type TipeDiskon } from "@/lib/produk";
import { createClient } from "@/lib/supabase/client";

const input = "mt-1 w-full isian ";
const chip = "rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:border-(--aksen) hover:text-(--aksen)";

type Gambar = { path: string | null; file: File | null; url: string | null };
const KOSONG: Gambar = { path: null, file: null, url: null };
const dariPath = (path: string | null): Gambar => ({ path, file: null, url: urlGambar(path) });

type BarisVarian = { key: number; id: string | null; nama: string; harga: string; gambar: Gambar };

let kunciBaris = 0; // kunci React unik antarbaris varian

const JENIS = ["image/png", "image/jpeg", "image/webp"];

function KotakGambar({
  g, onUbah, lacak, ukuran, label,
}: {
  g: Gambar;
  onUbah: (g: Gambar) => void;
  lacak: (url: string) => void;
  ukuran: string;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        aria-label={label}
        className={`${ukuran} flex items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-(--aksen) hover:text-(--aksen)`}
      >
        {g.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={g.url} alt="" className="h-full w-full object-cover" />
        ) : (
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 8a2 2 0 0 1 2-2h1.5l1.2-1.6A1 1 0 0 1 8.5 4h7a1 1 0 0 1 .8.4L17.5 6H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
            <circle cx="12" cy="12.5" r="3.2" />
          </svg>
        )}
      </button>
      {g.url && (
        <button
          type="button"
          onClick={() => onUbah(KOSONG)}
          aria-label="Hapus gambar"
          className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-slate-800 text-xs leading-none text-white"
        >
          ×
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept={JENIS.join(",")}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f || !JENIS.includes(f.type)) return;
          const url = URL.createObjectURL(f);
          lacak(url);
          onUbah({ path: null, file: f, url });
        }}
      />
    </div>
  );
}

export default function FormProduk({ p, kategori, onTutup }: { p: Produk | null; kategori: string[]; onTutup: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const urlSementara = useRef<string[]>([]);
  const lacak = (u: string) => urlSementara.current.push(u);

  const [sibuk, mulai] = useTransition();

  const [nama, setNama] = useState(p?.nama ?? "");
  const [harga, setHarga] = useState(p ? String(p.harga) : "");
  const [gambar, setGambar] = useState<Gambar>(dariPath(p?.gambar_path ?? null));
  const [tampil, setTampil] = useState(p?.tampil ?? true);

  const punyaKategori = !!p && p.kategori !== "Lainnya";
  const [bukaKategori, setBukaKategori] = useState(punyaKategori);
  const [kat, setKat] = useState(punyaKategori ? p!.kategori : "");

  const [bukaVarian, setBukaVarian] = useState(!!p?.varian.length);
  const barisBaru = (): BarisVarian => ({ key: kunciBaris++, id: null, nama: "", harga: "", gambar: KOSONG });
  const [varian, setVarian] = useState<BarisVarian[]>(
    () => (p?.varian ?? []).map((v) => ({ key: kunciBaris++, id: v.id, nama: v.nama, harga: v.harga === null ? "" : String(v.harga), gambar: dariPath(v.gambar_path) })),
  );
  const ubahVarian = (key: number, isi: Partial<BarisVarian>) =>
    setVarian((a) => a.map((v) => (v.key === key ? { ...v, ...isi } : v)));

  const [bukaDiskon, setBukaDiskon] = useState(!!p?.diskon_tipe);
  const [tipe, setTipe] = useState<TipeDiskon>(p?.diskon_tipe ?? "persen");
  const [nilai, setNilai] = useState(p?.diskon_nilai ? String(p.diskon_nilai) : "");

  // dialog bawaan browser: backdrop dan fokus terkunci sudah ditangani; Esc sengaja tidak menutup
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  useEffect(() => () => urlSementara.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const angkaHarga = Number(harga);
  const angkaNilai = Number(nilai);
  const hargaJadi = harga !== "" && nilai !== "" ? hargaSetelahDiskon(angkaHarga, tipe, angkaNilai) : null;

  const kirim = () =>
    mulai(async () => {
      if (bukaDiskon) {
        if (!Number.isInteger(angkaNilai) || angkaNilai < 1) return notif.gagal("Isi nilai diskon (angka bulat).");
        if (tipe === "persen" && angkaNilai > 100) return notif.gagal("Diskon persen maksimal 100.");
        if (tipe === "nominal" && angkaNilai > angkaHarga) return notif.gagal("Diskon tidak boleh lebih besar dari harga.");
      }
      const db = createClient();
      const baru: string[] = [];
      try {
        const { data } = await db.auth.getUser();
        if (!data.user) throw new Error("Sesi habis, masuk lagi.");
        // karyawan mengunggah ke folder pemilik
        const { data: kar } = await db.from("karyawan").select("owner_id").eq("user_id", data.user.id).maybeSingle();
        const uid = kar?.owner_id ?? data.user.id;
        const unggah = async (g: Gambar) => {
          if (!g.file) return g.path;
          const path = await unggahGambar(db, uid, g.file);
          baru.push(path);
          return path;
        };

        const gambarPath = await unggah(gambar);
        const daftarVarian = [];
        if (bukaVarian) {
          for (const v of varian) {
            daftarVarian.push({
              id: v.id,
              nama: v.nama,
              harga: v.harga.trim() === "" ? null : Number(v.harga),
              gambar_path: await unggah(v.gambar),
            });
          }
        }

        const { error } = await simpanProduk(p?.id ?? null, {
          nama,
          kategori: bukaKategori ? kat : "",
          harga: angkaHarga,
          tampil,
          gambar_path: gambarPath,
          diskon_tipe: bukaDiskon ? tipe : null,
          diskon_nilai: bukaDiskon ? angkaNilai : null,
          varian: daftarVarian,
        });
        if (error) {
          if (baru.length) await db.storage.from(BUCKET_PRODUK).remove(baru);
          notif.gagal(error);
        } else {
          notif.sukses(p ? "Produk diperbarui" : "Produk ditambahkan");
          onTutup();
        }
      } catch (e) {
        if (baru.length) await db.storage.from(BUCKET_PRODUK).remove(baru);
        notif.gagal(e instanceof Error ? e.message : "Terjadi kesalahan.");
      }
    });

  useKunciScroll();
  const luar = useTutupLuar(onTutup, sibuk);

  return (
    <dialog
      ref={dlg}
      aria-labelledby="judul-form-produk"
      onCancel={(e) => e.preventDefault()}
      {...luar}
      className="modal-masuk lembar max-w-lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          kirim();
        }}
        className="flex max-h-[90dvh] flex-col"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="judul-form-produk" className="text-lg font-semibold tracking-tight">
            {p ? "Ubah produk" : "Tambah produk"}
          </h2>
          <button
            type="button"
            onClick={onTutup}
            disabled={sibuk}
            aria-label="Tutup"
            className="tutup"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex items-start gap-4">
            <div className="text-center">
              <KotakGambar g={gambar} onUbah={setGambar} lacak={lacak} ukuran="size-24" label="Pilih gambar produk" />
              <span className="mt-1 block text-xs text-slate-400">Opsional</span>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <label className="block text-sm font-medium">
                Nama
                <input value={nama} onChange={(e) => setNama(e.target.value)} required autoFocus className={input} />
              </label>
              <label className="block text-sm font-medium">
                Harga (Rp)
                <input
                  value={harga}
                  onChange={(e) => setHarga(e.target.value)}
                  type="number"
                  min={0}
                  step={1}
                  required
                  inputMode="numeric"
                  className={input}
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-3 py-2.5">
            <div className="min-w-0">
              <p id="label-tampil" className="text-sm font-medium">{tampil ? "Tampil" : "Sembunyi"}</p>
              <p className="text-xs text-slate-500">
                {tampil ? "Produk muncul di menu pelanggan." : "Produk tidak muncul di menu pelanggan."}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={tampil}
              aria-labelledby="label-tampil"
              onClick={() => setTampil((t) => !t)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${tampil ? "aksen-bg" : "bg-slate-300"}`}
            >
              <span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${tampil ? "translate-x-5" : ""}`} />
            </button>
          </div>

          {(!bukaKategori || !bukaVarian || !bukaDiskon) && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Opsional:</span>
              {!bukaKategori && <button type="button" onClick={() => setBukaKategori(true)} className={chip}>+ Kategori</button>}
              {!bukaVarian && (
                <button
                  type="button"
                  onClick={() => {
                    setBukaVarian(true);
                    if (!varian.length) setVarian([barisBaru()]);
                  }}
                  className={chip}
                >
                  + Varian
                </button>
              )}
              {!bukaDiskon && <button type="button" onClick={() => setBukaDiskon(true)} className={chip}>+ Diskon</button>}
            </div>
          )}

          {bukaKategori && (
            <section className="rounded-2xl border border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <label htmlFor="kategori-produk" className="text-sm font-medium">Kategori</label>
                <button type="button" onClick={() => { setBukaKategori(false); setKat(""); }} className="text-xs font-medium text-slate-500 hover:text-red-600">
                  Hapus
                </button>
              </div>
              <input id="kategori-produk" value={kat} onChange={(e) => setKat(e.target.value)} list="kategori" placeholder="Makanan" className={input} />
              <datalist id="kategori">
                {kategori.map((k) => <option key={k} value={k} />)}
              </datalist>
            </section>
          )}

          {bukaVarian && (
            <section className="rounded-2xl border border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Varian</span>
                <button type="button" onClick={() => { setBukaVarian(false); setVarian([]); }} className="text-xs font-medium text-slate-500 hover:text-red-600">
                  Hapus semua
                </button>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">Misalnya ukuran atau rasa. Kosongkan harga kalau sama dengan harga produk.</p>
              <ul className="mt-3 space-y-2">
                {varian.map((v) => (
                  <li key={v.key} className="flex items-center gap-2">
                    <KotakGambar g={v.gambar} onUbah={(g) => ubahVarian(v.key, { gambar: g })} lacak={lacak} ukuran="size-12" label="Pilih gambar varian" />
                    <input
                      value={v.nama}
                      onChange={(e) => ubahVarian(v.key, { nama: e.target.value })}
                      required
                      placeholder="Nama varian"
                      aria-label="Nama varian"
                      className="min-w-0 flex-1 isian "
                    />
                    <input
                      value={v.harga}
                      onChange={(e) => ubahVarian(v.key, { harga: e.target.value })}
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      placeholder="Harga"
                      aria-label="Harga varian (Rp)"
                      className="w-24 isian "
                    />
                    <button
                      type="button"
                      onClick={() => setVarian((a) => a.filter((x) => x.key !== v.key))}
                      aria-label="Hapus varian"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-lg leading-none text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              {varian.length < 20 && (
                <button type="button" onClick={() => setVarian((a) => [...a, barisBaru()])} className="mt-3 text-sm font-medium text-(--aksen)">
                  + Tambah varian
                </button>
              )}
            </section>
          )}

          {bukaDiskon && (
            <section className="rounded-2xl border border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Diskon</span>
                <button type="button" onClick={() => { setBukaDiskon(false); setNilai(""); }} className="text-xs font-medium text-slate-500 hover:text-red-600">
                  Hapus
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div role="group" aria-label="Jenis diskon" className="flex shrink-0 rounded-2xl bg-slate-100 p-0.5 text-sm font-medium">
                  {(["persen", "nominal"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={tipe === t}
                      onClick={() => setTipe(t)}
                      className={`rounded-[10px] px-3 py-1.5 ${tipe === t ? "bg-white text-(--aksen) shadow-sm" : "text-slate-500"}`}
                    >
                      {t === "persen" ? "%" : "Rp"}
                    </button>
                  ))}
                </div>
                <input
                  value={nilai}
                  onChange={(e) => setNilai(e.target.value)}
                  type="number"
                  min={1}
                  max={tipe === "persen" ? 100 : undefined}
                  step={1}
                  required
                  inputMode="numeric"
                  placeholder={tipe === "persen" ? "10" : "5000"}
                  aria-label="Nilai diskon"
                  className="min-w-0 flex-1 isian "
                />
              </div>
              {hargaJadi !== null && (
                <p className="mt-2 text-sm text-slate-500">
                  Harga jadi <span className="font-medium tabular-nums text-slate-900">{rupiah(hargaJadi)}</span>
                </p>
              )}
            </section>
          )}
        </div>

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
