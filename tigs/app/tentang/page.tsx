import Image from "next/image";
import Link from "next/link";
import logo from "@/public/logo-lengkap.png";

export const metadata = {
  title: "Tigs — pesan lewat QR untuk usaha Anda",
  description: "Pelanggan scan QR di meja, pesan sendiri, pesanan langsung masuk ke dapur dan kasir.",
};

const fitur = [
  { j: "Pesan lewat QR", d: "Setiap meja punya kode QR. Pelanggan scan, pilih menu, kirim pesanan tanpa unduh aplikasi dan tanpa akun." },
  { j: "Papan pesanan langsung", d: "Pesanan masuk seketika dengan status baru, diproses, siap, selesai. Pelanggan ikut melacak pesanannya." },
  { j: "Menu lengkap", d: "Produk dengan foto, varian, diskon, dan stok tersedia/habis. Impor banyak produk sekaligus." },
  { j: "Kasir", d: "Catat pesanan pembeli yang datang langsung memakai tampilan yang sama dengan pelanggan." },
  { j: "Laporan penjualan", d: "Omzet per hari dan produk terlaris untuk 1, 7, atau 30 hari." },
  { j: "Karyawan & cabang", d: "Beri karyawan izin menu tertentu, dan kelola banyak cabang dari satu akun." },
];

const langkah = [
  ["Daftar", "Buat akun dengan email atau Google, lalu isi profil usaha."],
  ["Isi menu & cetak QR", "Tambah produk, buat tempat/meja, cetak kartu QR."],
  ["Terima pesanan", "Pelanggan scan dan pesan. Anda tinggal memantau dan memproses."],
];

export default function Tentang() {
  return (
    <main className="tema-tigs bg-white text-slate-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Image src={logo} alt="Tigs" preload className="h-10 w-auto" />
        <Link href="/" className="rounded-full aksen-bg px-5 py-2 text-sm font-semibold text-white transition hover:brightness-125">
          Masuk / Daftar
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16 text-center lg:py-24">
        <h1 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight lg:text-5xl">
          Pelanggan pesan sendiri, usaha Anda lebih sigap
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-500">
          Tigs mengubah meja usaha Anda menjadi pemesanan digital: scan QR, pilih menu, pesanan langsung muncul di layar Anda.
        </p>
        <Link href="/" className="mt-8 inline-block rounded-full aksen-bg px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-black/15 transition hover:brightness-125">
          Mulai sekarang
        </Link>
      </section>

      <section className="bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-semibold tracking-tight">Yang Anda dapatkan</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fitur.map((f) => (
              <div key={f.j} className="rounded-3xl border border-slate-200 bg-white p-6">
                <h3 className="font-semibold">{f.j}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-center text-2xl font-semibold tracking-tight">Cara kerjanya</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-3">
          {langkah.map(([j, d], i) => (
            <li key={j} className="text-center">
              <span className="mx-auto flex size-10 items-center justify-center rounded-full aksen-bg font-semibold text-white">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{j}</h3>
              <p className="mt-1 text-sm text-slate-500">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-6 pb-20">
        <div className="mx-auto max-w-3xl rounded-[2rem] aksen-bg px-6 py-12 text-center text-white">
          <h2 className="text-2xl font-semibold tracking-tight">Tawaran Tigs</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/80">
            Tanpa biaya langganan. Biaya layanan hanya Rp1.000 per pesanan, dan Anda yang memilih: ditanggung pelanggan atau ditanggung toko.
          </p>
          <Link href="/" className="mt-7 inline-block rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-(--aksen) transition hover:bg-slate-100">
            Daftar gratis
          </Link>
        </div>
      </section>
    </main>
  );
}
