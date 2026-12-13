import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ambilAkses } from "@/lib/akses-server";
import type { Produk } from "@/lib/produk";
import DaftarProduk from "@/components/daftar-produk";

export const metadata: Metadata = { title: "Produk" };

async function Isi() {
  const db = await createClient();
  const { usahaId, pemilikId } = await ambilAkses();
  const { data, error } = await db
    .from("produk")
    .select("id,nama,kategori,harga,tersedia,tampil,gambar_path,diskon_tipe,diskon_nilai,varian:varian_produk(id,nama,harga,gambar_path,urutan)")
    .eq("usaha_id", usahaId)
    .order("kategori")
    .order("nama");
  if (error) return <p className="text-sm text-red-600">Gagal memuat produk: {error.message}</p>;
  type Baris = Omit<Produk, "varian"> & { varian: (Produk["varian"][number] & { urutan: number })[] };
  const produk: Produk[] = (data as Baris[]).map((p) => ({
    ...p,
    varian: [...p.varian].sort((a, b) => a.urutan - b.urutan),
  }));
  return <DaftarProduk key={usahaId} data={produk} pemilikId={pemilikId} />;
}

export default function HalamanProduk() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Memuat produk...</p>}>
      <Isi />
    </Suspense>
  );
}
