"use client";

import { useActionState, useEffect, useState } from "react";
import { PesanHasil } from "@/components/notifikasi";
import { simpanUsaha } from "@/app/dashboard/pengaturan/actions";

type Usaha = { nama: string; telepon: string | null };

const input = "mt-1 w-full isian ";

function BidangLogo({ nama, logoUrl }: { nama: string; logoUrl: string | null }) {
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [hapus, setHapus] = useState(false);

  useEffect(() => () => { if (pratinjau) URL.revokeObjectURL(pratinjau); }, [pratinjau]);

  const tampil = hapus ? null : (pratinjau ?? logoUrl);

  return (
    <div>
      <span className="block text-sm font-medium">Logo</span>
      <div className="mt-1 flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-2xl font-semibold text-slate-400">
          {tampil ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tampil} alt="Logo usaha" className="h-full w-full object-cover" />
          ) : (
            (nama.trim()[0] ?? "T").toUpperCase()
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <input
            name="logo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPratinjau(f ? URL.createObjectURL(f) : null);
              if (f) setHapus(false);
            }}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-lembut file:px-3 file:py-2 file:text-sm file:font-medium file:text-(--aksen) hover:file:bg-lembut"
          />
          <p className="text-xs text-slate-500">PNG, JPG, atau WebP. Maksimal 1 MB, disarankan persegi.</p>
          {(logoUrl || pratinjau) && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                name="hapus_logo"
                type="checkbox"
                checked={hapus}
                onChange={(e) => setHapus(e.target.checked)}
              />
              Hapus logo
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FormUsaha({ u, logoUrl }: { u: Usaha | null; logoUrl: string | null }) {
  const [h, aksi, sibuk] = useActionState(simpanUsaha, {});
  return (
    <form action={aksi} className="mt-4 space-y-3 kartu p-4">
      <BidangLogo key={logoUrl ?? "tanpa-logo"} nama={u?.nama ?? ""} logoUrl={logoUrl} />
      <label className="block text-sm font-medium">
        Nama usaha atau toko
        <input name="nama" required defaultValue={u?.nama} className={input} />
      </label>
      <label className="block text-sm font-medium">
        Nomor telepon
        <input name="telepon" type="tel" defaultValue={u?.telepon ?? ""} className={input} />
      </label>
      <button disabled={sibuk} className="rounded-full aksen-bg px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {sibuk ? "Menyimpan..." : "Simpan"}
      </button>
      <PesanHasil h={h} />
    </form>
  );
}
