import { ambilAkses } from "@/lib/akses-server";
import PilihUsaha from "./pilih-usaha";

// Akun dengan lebih dari satu usaha (milik atau diikuti): tombol ganti usaha. Selain itu tidak tampil.
export default async function UsahaAktif({ id, posisi, className }: { id: string; posisi: string; className?: string }) {
  const a = await ambilAkses();
  if (a.usaha.length < 2) return null;
  return <PilihUsaha id={id} usaha={a.usaha} aktifId={a.usahaId} posisi={posisi} className={className} kerja={a.ikut.map((u) => u.id)} kelola={!a.karyawan} />;
}
