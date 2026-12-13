import { ambilAkses } from "@/lib/akses-server";
import PilihUsaha from "./pilih-usaha";

// Pemilik dengan lebih dari satu usaha: tombol ganti usaha. Selain itu tidak tampil.
export default async function UsahaAktif({ id, posisi, className }: { id: string; posisi: string; className?: string }) {
  const a = await ambilAkses();
  if (a.karyawan || a.usaha.length < 2) return null;
  return <PilihUsaha id={id} usaha={a.usaha} aktifId={a.usahaId} posisi={posisi} className={className} />;
}
