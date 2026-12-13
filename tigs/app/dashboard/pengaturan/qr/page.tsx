import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import { KelolaMeja } from "@/components/pengaturan";
import KepalaSub from "@/components/kepala-sub";

export const metadata: Metadata = { title: "QR tempat" };

async function Meja() {
  const db = await createClient();
  const { usahaId } = await ambilAkses();
  const [{ data, error }, { data: usaha }] = await Promise.all([
    db.from("meja").select("id,nama").eq("usaha_id", usahaId).neq("nama", "Kasir"),
    db.from("usaha").select("nama,logo_path").eq("id", usahaId).maybeSingle(),
  ]);
  if (error) return <p className="mt-4 text-sm text-red-600">Gagal memuat tempat: {error.message}</p>;
  const urut = data.sort((a, b) => a.nama.localeCompare(b.nama, "id", { numeric: true }));
  const logo = usaha?.logo_path ? db.storage.from("logo").getPublicUrl(usaha.logo_path).data.publicUrl : null;
  return <KelolaMeja key={usahaId} meja={urut} usaha={usaha?.nama ?? "Tigs"} logo={logo} />;
}

export default function QrTempat() {
  return (
    <div className="mx-auto max-w-2xl">
      <KepalaSub judul="QR tempat" />
      <p className="mt-1 text-sm text-slate-500">Pilih tempat lalu cetak QR-nya. Pelanggan scan QR untuk membuka halaman pesan.</p>
      <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Memuat tempat...</p>}>
        <Meja />
      </Suspense>
    </div>
  );
}
