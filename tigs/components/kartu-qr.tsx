"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

const LANGKAH = ["Scan QR ini dengan kamera HP", "Pilih menu yang diinginkan", "Kirim pesanan, lalu tunggu di tempat"];

// Kartu QR satu tempat: logo + nama usaha, QR (logo di tengah), nama tempat, dan panduan memesan.
// Dipakai di halaman cetak dan di jendela "Lihat".
export default function KartuQr({ mejaId, nama, usaha, logo }: { mejaId: string; nama: string; usaha: string; logo: string | null }) {
  const [svg, setSvg] = useState("");

  useEffect(() => {
    let batal = false;
    // level koreksi H: QR tetap terbaca walau tengahnya tertutup logo
    QRCode.toString(`${window.location.origin}/pesan/${mejaId}`, { type: "svg", margin: 0, errorCorrectionLevel: "H" }).then((x) => {
      if (!batal) setSvg(x);
    });
    return () => {
      batal = true;
    };
  }, [mejaId]);

  return (
    <div className="flex break-inside-avoid flex-col items-center gap-3 rounded-[2rem] border border-slate-200 bg-white p-6 text-center text-slate-900 print:rounded-none print:border-dashed">
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && <img src={logo} alt="" className="size-9 rounded-full object-cover ring-2 ring-(--aksen)" />}
        <span className="text-sm font-semibold">{usaha}</span>
      </div>

      <div className="relative aspect-square w-full max-w-[220px]">
        <div className="size-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        {logo && (
          <div className="absolute top-1/2 left-1/2 size-[22%] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-[3px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" className="size-full rounded-2xl object-cover" />
          </div>
        )}
      </div>

      <p className="aksen-bg rounded-full px-8 py-1.5 text-2xl font-bold tracking-tight">{nama}</p>

      <div className="w-full border-t border-dashed border-slate-300 pt-3 text-left">
        <p className="text-center text-xs font-semibold tracking-wide text-slate-700 uppercase">Cara memesan</p>
        <ol className="mt-2 space-y-1.5">
          {LANGKAH.map((l, i) => (
            <li key={l} className="flex items-center gap-2 text-xs text-slate-600">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full aksen-bg text-[11px] font-semibold">
                {i + 1}
              </span>
              {l}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
