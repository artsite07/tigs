import Image from "next/image";
import TombolKenali from "@/components/tombol-kenali";
import LoginForm from "@/components/login-form";
import logo from "@/public/logo-lengkap.png";

// Desktop: dua kolom (merek | form) setinggi layar, tanpa gulir. Mobile: satu kolom.
export default function Home() {
  return (
    <main className="tema-tigs flex flex-1 items-center justify-center bg-white px-6 py-10 text-slate-900 lg:h-dvh lg:flex-none lg:overflow-hidden lg:py-6">
      <div className="flex w-full max-w-sm flex-col lg:max-w-4xl lg:flex-row lg:items-center lg:gap-16">
        <div className="mb-8 text-center lg:mb-0 lg:flex-1">
          <Image
            src={logo}
            alt="Tigs"
            preload
            className="mx-auto h-auto w-32 lg:h-[34dvh] lg:max-h-72 lg:w-auto"
          />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight lg:text-3xl">Selamat datang</h1>
          <p className="mt-1.5 text-sm text-slate-500">Masuk atau daftar untuk melanjutkan ke Tigs.</p>
          <div className="mt-5"><TombolKenali /></div>
        </div>
        <div className="w-full lg:max-w-sm lg:flex-1">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
