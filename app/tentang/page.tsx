import Image from "next/image";
import Link from "next/link";
import FotoOrang from "@/components/foto-orang";
import { biaya, fitur, langkah, pelanggan } from "@/lib/tentang";
import logo from "@/public/logo-lengkap.png";

export const metadata = {
  title: "Tigs — pesan lewat QR untuk usaha Anda",
  description: "Pelanggan scan QR di meja, pesan sendiri, pesanan langsung masuk ke dapur.",
};

export default function Tentang() {
  return (
    <main className="tema-tigs bg-white text-slate-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" aria-label="Tigs"><Image src={logo} alt="Tigs" preload className="h-10 w-auto" /></Link>
        <Link href="/" className="rounded-full aksen-bg px-5 py-2 text-sm font-semibold text-white transition hover:brightness-125">
          Masuk / Daftar
        </Link>
      </header>

      <section className="mx-auto grid max-w-6xl grid-cols-2 items-end gap-x-4 px-6 pt-12 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-x-8 lg:pt-16">
        <div className="col-span-2 pb-10 text-center lg:order-2 lg:col-span-1 lg:self-center lg:pb-24">
          <h1 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight lg:text-5xl">
            Pelanggan pesan sendiri, usaha Anda lebih sigap
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-slate-500">
            Tigs mengubah meja usaha Anda menjadi pemesanan digital: scan QR, pilih menu, pesanan langsung muncul di layar Anda.
          </p>
          <Link href="/" className="mt-8 inline-block rounded-full aksen-bg px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-black/15 transition hover:brightness-125">
            Mulai sekarang
          </Link>
        </div>
        <FotoOrang src="/orang/hero-cewe.png" alt="Pelanggan memindai kode QR di meja dengan ponselnya" utama className="order-2 mx-auto w-full max-w-xs lg:order-1" />
        <FotoOrang src="/orang/hero-cowo.png" alt="Pemilik usaha memantau pesanan masuk dari tablet" utama className="order-3 mx-auto w-full max-w-xs" />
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
        <h2 className="text-center text-2xl font-semibold tracking-tight">Pengalaman pelanggan Anda</h2>
        <ul className="mt-10 grid gap-6 sm:grid-cols-3">
          {pelanggan.map((p) => (
            <li key={p.j} className="text-center">
              <FotoOrang src={`/orang/${p.img}.png`} alt={p.alt} lebar={1000} tinggi={1000} className="mx-auto mb-4 w-44" />
              <h3 className="font-semibold">{p.j}</h3>
              <p className="mt-1 text-sm text-slate-500">{p.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-5xl">
        <h2 className="text-center text-2xl font-semibold tracking-tight">Cara kerjanya</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-3">
          {langkah.map((l, i) => (
            <li key={l.j} className="text-center">
              <FotoOrang src={`/orang/${l.img}.png`} alt={l.alt} lebar={1000} tinggi={1000} className="mx-auto mb-4 w-44" />
              <span className="mx-auto flex size-10 items-center justify-center rounded-full aksen-bg font-semibold text-white">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{l.j}</h3>
              <p className="mt-1 text-sm text-slate-500">{l.d}</p>
            </li>
          ))}
        </ol>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="mx-auto max-w-3xl rounded-[2rem] aksen-bg px-6 py-12 text-center text-white">
          <h2 className="text-2xl font-semibold tracking-tight">Tawaran Tigs</h2>
          <ul className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
            {biaya.map(([a, b]) => (
              <li key={a} className="rounded-2xl bg-white/10 px-4 py-4">
                <p className="text-xl font-semibold">{a}</p>
                <p className="mt-1 text-xs leading-relaxed text-white/75">{b}</p>
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-white/80">
            Biaya layanan disetor lewat transfer dengan bukti (minimal Rp50.000 sekali setor). Hitung mundur 7 hari baru dimulai saat yang belum disetor mencapai Rp100.000.
          </p>
          <Link href="/" className="mt-7 inline-block rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-(--aksen) transition hover:bg-slate-100">
            Daftar gratis
          </Link>
        </div>
      </section>
    </main>
  );
}
