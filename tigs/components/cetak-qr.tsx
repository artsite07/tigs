"use client";

import Link from "next/link";
import Tema from "./tema";
import KartuQr from "./kartu-qr";

type Tempat = { id: string; nama: string };

export default function CetakQr({ tempat, usaha, logo }: { tempat: Tempat[]; usaha: string; logo: string | null }) {
  return (
    <Tema logo={logo}>
    <div className="min-h-screen bg-white p-4 text-slate-900 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between print:hidden">
        <Link href="/dashboard/pengaturan/qr" className="text-sm font-medium text-(--aksen)">
          Kembali
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">{tempat.length} QR</span>
          <button
            onClick={() => window.print()}
            disabled={tempat.length === 0}
            className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Cetak
          </button>
        </div>
      </div>

      {tempat.length === 0 ? (
        <p className="text-center text-sm text-slate-500">Tidak ada tempat untuk dicetak.</p>
      ) : (
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-4 print:max-w-none print:gap-0">
          {tempat.map((t) => (
            <KartuQr key={t.id} mejaId={t.id} nama={t.nama} usaha={usaha} logo={logo} />
          ))}
        </div>
      )}
    </div>
    </Tema>
  );
}
