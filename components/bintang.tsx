"use client";

const Ikon = ({ penuh, kelas }: { penuh: boolean; kelas: string }) => (
  <svg viewBox="0 0 24 24" className={kelas} fill={penuh ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" aria-hidden>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />
  </svg>
);

// Tampilan nilai 1–5 (hanya baca).
export function Bintang({ n, kelas = "size-4" }: { n: number; kelas?: string }) {
  return (
    <span className="inline-flex text-amber-400" role="img" aria-label={`${n} dari 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ikon key={i} penuh={i <= n} kelas={kelas} />
      ))}
    </span>
  );
}

// Pilihan nilai 1–5 untuk pelanggan.
export function PilihBintang({ nilai, ubah }: { nilai: number; ubah: (n: number) => void }) {
  return (
    <div className="flex justify-center gap-1 text-amber-400" role="radiogroup" aria-label="Nilai">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={nilai === i} aria-label={`${i} bintang`} onClick={() => ubah(i)} className="p-1 transition active:scale-90">
          <Ikon penuh={i <= nilai} kelas="size-10" />
        </button>
      ))}
    </div>
  );
}
