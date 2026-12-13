import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { ambilIdentitasUsaha, metaUsaha } from "@/lib/meta-usaha";
import CetakQr from "@/components/cetak-qr";

export async function generateMetadata(): Promise<Metadata> {
  const { nama, logo } = await ambilIdentitasUsaha();
  return { ...metaUsaha(nama, logo), title: nama ? `Cetak QR · ${nama}` : "Cetak QR · Tigs" };
}
// Halaman menunggu data di server (bukan prerender) — tanpa ini `next build` gagal.
export const instant = false;

// ?ids=a,b,c → hanya tempat itu; tanpa ids → semua tempat
export default async function Halaman({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  const daftar = ids ? ids.split(",").filter(Boolean) : [];

  const db = await createClient();
  const { usahaId } = await ambilAkses();
  const dasar = () => db.from("meja").select("id,nama").eq("usaha_id", usahaId).neq("nama", "Kasir");
  const [{ data: meja, error }, { data: usaha }] = await Promise.all([
    daftar.length ? dasar().in("id", daftar) : dasar(),
    db.from("usaha").select("nama,logo_path").eq("id", usahaId).maybeSingle(),
  ]);

  if (error) return <p className="p-6 text-sm text-red-600">Gagal memuat tempat: {error.message}</p>;

  const urut = (meja ?? []).sort((a, b) => a.nama.localeCompare(b.nama, "id", { numeric: true }));
  const logo = usaha?.logo_path ? db.storage.from("logo").getPublicUrl(usaha.logo_path).data.publicUrl : null;

  return <CetakQr tempat={urut} usaha={usaha?.nama ?? "Tigs"} logo={logo} />;
}
