import Link from "next/link";
import Merek from "@/components/merek";
import Tagihan from "@/components/tagihan";
import { keluar } from "@/app/dashboard/actions";
import type { SetoranTransfer, StatusSetoran } from "@/lib/tagihan";

// Pengganti seluruh dashboard saat satu usaha terkunci (usaha lain di akun yang sama tidak terpengaruh).
export default function Terkunci({ nama, logo, s, riwayat, usahaId, pemilik }: { nama?: string; logo?: string | null; s: StatusSetoran; riwayat: SetoranTransfer[]; usahaId: string; pemilik: boolean }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 py-6">
      <Merek nama={nama} logo={logo} />
      <h1 className="mt-6 text-xl font-semibold tracking-tight">Usaha ini dikunci sementara</h1>
      <p className="mt-1 text-sm text-slate-500">
        Setoran biaya admin melewati batas waktu dan toleransi. Pesanan baru tidak diterima sampai setoran dikonfirmasi.
        {!pemilik && " Hubungi pemilik usaha untuk menyetor."}
      </p>
      <Tagihan s={s} riwayat={riwayat} usahaId={usahaId} boleh={pemilik} />
      <div className="mt-4 flex gap-2">
        <Link href="/usaha" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50">Ganti usaha</Link>
        <form action={keluar}>
          <button className="rounded-full px-4 py-2 text-sm font-medium text-red-600 hover:bg-slate-100">Keluar</button>
        </form>
      </div>
    </div>
  );
}
