import Image from "next/image";

// Orang transparan berlatar setengah lingkaran lembut. Berkas di public/orang/ (lihat docs/gambar-orang.md).
// Hero 3:4 (bawaan); kartu 1:1 → lebar=1000 tinggi=1000.
export default function FotoOrang({
  src, alt, className = "", lebar = 600, tinggi = 800, utama = false,
}: { src: string; alt: string; className?: string; lebar?: number; tinggi?: number; utama?: boolean }) {
  return (
    <div className={`relative ${className}`}>
      <div aria-hidden className="absolute inset-x-[8%] bottom-0 h-[80%] rounded-t-full bg-lembut" />
      <Image src={src} alt={alt} width={lebar} height={tinggi} preload={utama} className="relative h-auto w-full" />
    </div>
  );
}
